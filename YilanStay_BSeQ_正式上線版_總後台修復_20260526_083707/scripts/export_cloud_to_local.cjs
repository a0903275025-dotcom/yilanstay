const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

// 志鴻兄，這是專門為您準備的「民宿搬家腳本」
// 它會把雲端的 100 筆合法民宿資料抓下來，存到您電腦裡。

async function exportCloudToLocal() {
  try {
    console.log('🚀 志鴻兄，正在連線雲端資料庫...');
    
    // 使用您的管理員權限金鑰
    const serviceAccountPath = 'C:/Users/USER/Downloads/project-b4d5f9ea-c2a0-4ddd-a1b-firebase-adminsdk-fbsvc-721607bf95.json';
    
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(require(serviceAccountPath))
      });
    }

    const db = admin.firestore();
    console.log('📡 正在抓取「民宿名冊」集合內容...');
    
    const snapshot = await db.collection('bandbs').get();
    const data = [];
    
    snapshot.forEach(doc => {
      data.push({ id: doc.id, ...doc.data() });
    });

    console.log(`✅ 抓取完成！共 ${data.length} 筆民宿資料。`);

    const outputPath = path.join(__dirname, '../src/data/stays_backup.json');
    if (!fs.existsSync(path.dirname(outputPath))) {
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    }

    fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));
    console.log(`💾 資料已成功儲存至：${outputPath}`);
    console.log('🎉 志鴻兄，搬家大功告成！您現在電腦裡有所有資料了！');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ 搬家出錯了：', error);
    process.exit(1);
  }
}

exportCloudToLocal();
