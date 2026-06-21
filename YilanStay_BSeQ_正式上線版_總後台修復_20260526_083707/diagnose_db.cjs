const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

async function diagnose() {
  console.log("--- 🏁 YilanStay 資料庫深度診斷 ---");
  
  const collections = ['bandbs', 'bb_listings_unregistered', 'bb_listings_legal', 'illegal_intelligence'];
  
  for (const collName of collections) {
    const snapshot = await db.collection(collName).limit(3).get();
    console.log(`\n集合 [${collName}]: 發現 ${snapshot.size} 筆樣本 (前 3 筆)`);
    
    if (snapshot.empty) {
        console.log(`  - 該集合為空。`);
        continue;
    }

    snapshot.forEach(doc => {
      const data = doc.data();
      console.log(`  - ID: ${doc.id}`);
      console.log(`    名稱: ${data.name || '無'}`);
      console.log(`    電話: ${data.phone || '無'}`);
      console.log(`    Email: ${data.ownerEmail || data.email || '無'}`);
      console.log(`    徵信狀態: ${data.enrichment_status || '未設定 (Missing Field)'}`);
    });
  }
  process.exit(0);
}

diagnose();
