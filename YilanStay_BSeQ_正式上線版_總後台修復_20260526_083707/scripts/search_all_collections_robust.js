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

const COLLECTIONS = ['bandbs', 'users', 'claim_requests', 'bookings', 'leads', 'messages', 'bb_listings_legal'];

async function search() {
  console.log('🚀 開始在所有集合中搜尋與 0919-556947 相關的文件...');
  
  const target = '0919556947';
  let found = [];
  
  for (const colName of COLLECTIONS) {
    try {
      const querySnapshot = await getDocs(collection(db, colName));
      console.log(`集合 ${colName} 有 ${querySnapshot.size} 筆文件。`);
      
      querySnapshot.forEach(doc => {
        const data = doc.data();
        const dataStr = JSON.stringify(data);
        const cleanStr = dataStr.replace(/[^0-9]/g, '');
        
        if (cleanStr.includes(target) || dataStr.includes('0919-556947') || dataStr.includes('0919556947')) {
          found.push({
            collection: colName,
            id: doc.id,
            data: data
          });
        }
      });
    } catch (err) {
      console.log(`⚠️ 讀取集合 ${colName} 失敗:`, err.message);
    }
  }
  
  console.log('搜尋結果:', JSON.stringify(found, null, 2));
  process.exit(0);
}

search().catch(err => {
  console.error('❌ 搜尋失敗:', err);
  process.exit(1);
});
