const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function checkDocs() {
  const snapshot = await db.collection('bandbs').limit(10).get();
  snapshot.forEach(doc => {
    const data = doc.data();
    console.log(`ID: ${doc.id} | Name: ${data.name} | Phone: ${data.phone || 'N/A'} | Website: ${data.website || 'N/A'} | PlaceID: ${data.place_id || 'N/A'}`);
  });
  process.exit(0);
}

checkDocs();
