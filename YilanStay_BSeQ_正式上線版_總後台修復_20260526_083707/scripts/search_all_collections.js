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

const COLLECTIONS = ['bandbs', 'users', 'claim_requests', 'bookings', 'leads', 'messages'];

async function search() {
  console.log('正在全局搜尋整個 Firestore 所有集合中含有 0919-556947 或 0919556947 的數據...');
  
  for (const colName of COLLECTIONS) {
    try {
      const q = collection(db, colName);
      const snapshot = await getDocs(q);
      snapshot.forEach(doc => {
        const data = doc.data();
        const dataStr = JSON.stringify(data);
        if (dataStr.includes('0919-556947') || dataStr.includes('0919556947')) {
          console.log(`✨ 找到匹配！`);
          console.log(`集合: ${colName}`);
          console.log(`文件 ID: ${doc.id}`);
          console.log(`內容:`, JSON.stringify(data, null, 2));
        }
      });
    } catch (err) {
      console.error(`讀取集合 ${colName} 出錯:`, err.message);
    }
  }
  
  console.log('搜尋完成。');
  process.exit(0);
}

search().catch(err => {
  console.error('全局搜尋出錯:', err);
  process.exit(1);
});
