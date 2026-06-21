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

async function dump() {
  console.log('🚀 開始搜尋 Firestore 中電話號碼匹配 0919-556947 的民宿...');
  const querySnapshot = await getDocs(collection(db, 'bandbs'));
  console.log(`總共有 ${querySnapshot.size} 筆文件。`);
  
  const target = '0919556947';
  let found = [];
  
  querySnapshot.forEach(doc => {
    const data = doc.data();
    
    // 取得所有可能欄位，將非數字字元去掉後比較
    const phones = [
      data.contactPhone,
      data.phone,
      data.ownerPhone,
      data.ownerEmail,
      data.description,
      data.name
    ].filter(Boolean).map(val => String(val).replace(/[^0-9]/g, ''));
    
    const matched = phones.some(p => p.includes(target) || target.includes(p) && p.length > 5);
    
    // 或者直接搜尋包含 0919-556-947 的字串
    const dataStr = JSON.stringify(data);
    const hasMatchStr = dataStr.includes('0919-556-947') || dataStr.includes('0919-556947') || dataStr.includes('0919556947');
    
    if (matched || hasMatchStr) {
      found.push({
        id: doc.id,
        name: data.name,
        contactPhone: data.contactPhone,
        address: data.address,
        ownerEmail: data.ownerEmail,
        raw: data
      });
    }
  });
  
  console.log('搜尋結果:', JSON.stringify(found, null, 2));
  process.exit(0);
}

dump().catch(err => {
  console.error('❌ 獲取失敗:', err);
  process.exit(1);
});
