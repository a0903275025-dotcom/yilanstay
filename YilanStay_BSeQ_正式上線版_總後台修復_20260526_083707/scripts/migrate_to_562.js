import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc, setDoc, deleteDoc } from "firebase/firestore";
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

async function migrate() {
  console.log('🚀 開始執行宜蘭行館資料庫遷移與垃圾清理任務...');
  
  // 1. 刪除多餘的垃圾空殼 ID "ilan_inn"（預防性清理）
  try {
    const junkRef = doc(db, 'bandbs', 'ilan_inn');
    await deleteDoc(junkRef);
    console.log('🧹 已清理垃圾殼 ID: ilan_inn');
  } catch (err) {
    console.error('清理 junk_inn 出錯 (不影響遷移):', err);
  }

  // 2. 獲取原正統民宿資料 ",YL_0990,"
  const oldRef = doc(db, 'bandbs', ',YL_0990,');
  const oldSnap = await getDoc(oldRef);

  if (oldSnap.exists()) {
    const oldData = oldSnap.data();
    console.log('📥 讀取到原始民宿資料:', oldData.name);

    // 3. 構造主鍵鎖死為 "562" 且綁定會長親授電話之新資料
    const newData = {
      ...oldData,
      id: ',562,',
      trackingId: ',562,',
      contactPhone: '0919-556947', // 綁定會長親授登入電話
      updatedAt: new Date().toISOString()
    };

    // 4. 寫入新主鍵文件 ",562,"
    const newRef = doc(db, 'bandbs', ',562,');
    await setDoc(newRef, newData);
    console.log('✅ 已成功將資產寫入鎖死內部主鍵: ,562,');

    // 5. 刪除原有的舊主鍵文件 ",YL_0990,"
    await deleteDoc(oldRef);
    console.log('🗑️ 已成功刪除舊有的民宿文件: ,YL_0990,');
  } else {
    console.warn('⚠️ 找不到原始文件 ,YL_0990,。檢查是否已經完成遷移？');
    // 如果找不到，確認是否有 ",562," 存在
    const checkRef = doc(db, 'bandbs', ',562,');
    const checkSnap = await getDoc(checkRef);
    if (checkSnap.exists()) {
      console.log('✅ 內部主鍵 ,562, 已存在且正常。資料:', checkSnap.data().name);
    } else {
      console.error('❌ 嚴重錯誤：找不到任何原始資料！');
    }
  }

  console.log('🎉 遷移清理任務順利完成！');
  process.exit(0);
}

migrate().catch(err => {
  console.error('❌ 遷移清理出錯:', err);
  process.exit(1);
});
