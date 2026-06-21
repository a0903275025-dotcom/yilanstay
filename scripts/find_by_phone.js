import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import dotenv from 'dotenv';

dotenv.config();

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function find() {
  console.log('正在從 Firebase Firestore 查詢電話為 0919-556947 或 0919556947 的民宿資料...');
  const q = collection(db, 'bandbs');
  const querySnapshot = await getDocs(q);
  
  let found = [];
  querySnapshot.forEach((doc) => {
    const data = doc.data();
    const phone = data.contactPhone || '';
    // 比較 contactPhone 或是整體資料是否包含該電話號碼
    if (phone.includes('0919-556947') || phone.includes('0919556947') || 
        JSON.stringify(data).includes('0919-556947') || JSON.stringify(data).includes('0919556947')) {
      found.push({
        id: doc.id,
        name: data.name,
        contactPhone: data.contactPhone,
        address: data.address
      });
    }
  });

  console.log('查詢結果:', JSON.stringify(found, null, 2));
  process.exit(0);
}

find().catch(err => {
  console.error('查詢出錯:', err);
  process.exit(1);
});
