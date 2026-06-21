const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

async function checkBattleStatus() {
  console.log("--- 🕵️ YilanStay 徵信戰果脈搏檢查 ---");
  
  const snapshot = await db.collection('bandbs').get();
  let completed = 0;
  let hasPhone = 0;
  let hasEmail = 0;
  let hasLine = 0;
  let commaIds = 0;

  snapshot.forEach(doc => {
    const data = doc.data();
    if (data.enrichment_status === 'completed') completed++;
    if (data.phone && data.phone !== "" && data.phone !== "N/A") hasPhone++;
    if (data.ownerEmail && data.ownerEmail !== "") hasEmail++;
    if (data.line_id && data.line_id !== "") hasLine++;
    if (typeof data.id === 'string' && data.id.startsWith(',') && data.id.endsWith(',')) commaIds++;
  });

  console.log(`總樣本數: ${snapshot.size}`);
  console.log(`✅ 已完成深度徵信: ${completed}`);
  console.log(`📞 已捕獲電話: ${hasPhone}`);
  console.log(`📧 已捕獲 Email: ${hasEmail}`);
  console.log(`💬 已捕獲 LINE ID: ${hasLine}`);
  console.log(`🆔 ID 格式規範化: ${commaIds}`);
  
  process.exit(0);
}

checkBattleStatus();
