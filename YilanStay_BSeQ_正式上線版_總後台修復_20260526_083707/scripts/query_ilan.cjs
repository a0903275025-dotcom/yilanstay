const admin = require('firebase-admin');
const serviceAccount = require('C:\\Users\\USER\\Downloads\\project-b4d5f9ea-c2a0-4ddd-a1b-firebase-adminsdk-fbsvc-721607bf95.json');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

async function run() {
  console.log('查詢中...');
  const snapshot = await db.collection('bandbs').get();
  console.log(`總共有 ${snapshot.size} 家民宿`);
  
  let found = [];
  snapshot.forEach(doc => {
    const data = doc.data();
    if (
      (data.name && data.name.includes('行館')) || 
      (data.name && data.name.includes('宜蘭行館')) ||
      (data.address && data.address.includes('親河路'))
    ) {
      found.push({
        id: doc.id,
        name: data.name,
        address: data.address,
        idField: data.id,
        trackingId: data.trackingId
      });
    }
  });
  
  console.log('符合條件的民宿:', JSON.stringify(found, null, 2));
  process.exit(0);
}

run().catch(err => {
  console.error('查詢失敗:', err);
  process.exit(1);
});
