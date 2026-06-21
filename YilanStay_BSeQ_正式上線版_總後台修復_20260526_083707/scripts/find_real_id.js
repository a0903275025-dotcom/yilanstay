import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc } from "firebase/firestore";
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
  console.log('正在從 Firebase Firestore 查詢 ,YL_0990, 民宿資料...');
  const docRef = doc(db, "bandbs", ",YL_0990,");
  const docSnap = await getDoc(docRef);
  
  if (docSnap.exists()) {
    console.log('查詢結果:', JSON.stringify(docSnap.data(), null, 2));
  } else {
    console.log('找不到該文件！');
  }
  process.exit(0);
}

find().catch(err => {
  console.error('查詢出錯:', err);
  process.exit(1);
});
