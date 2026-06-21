import { initializeApp } from "firebase/app";
import { getFirestore, doc, updateDoc } from "firebase/firestore";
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

const updatedData = {
  name: '宜蘭行館 (18人包棟)',
  description: '宜蘭行館位於親水公園旁，有著充滿設計感的歐式建築外觀，週邊圍繞著美麗的田園景緻，輕鬆享受悠閒漫活的氛圍。挑高富麗的大廳，提供您與同行親友最佳的互動空間。雅緻明亮的客房，給您最舒適的休息環境。宜蘭行館邀您同遊美麗的蘭陽，創造您專屬的美好宜蘭記憶。',
  address: '宜蘭縣五結鄉親河路2段149號',
  region: '五結鄉',
  category: '包棟民宿',
  price: 10000,
  weekdayPrice: 10000,
  weekendPrice: 22000,
  isLegal: true,
  imageUrl: 'https://ilaninn.yilantravel.net/images/photo/7.jpg',
  ownerEmail: 'a0903275025@gmail.com', // 原始 ownerEmail
  commissionRate: 0.1,
  contactPhone: '0916273169',
  isClaimed: true,
  priority: 99,
  totalRooms: 5,
  maxPeople: 18,
  roomTypes: ['雙人套房', '四人套房', '六人套房'],
  lowestPriceGuaranteed: true,
  warningCount: 0,
  verificationCode: 'VERIFIED_ILAN',
  detailedDescription: '宜蘭行館提供優質歐式包棟體驗，親水公園步行僅一分鐘。全館一天僅接待一組客人，寵物友善，提供麻將、烤肉場地及美味手作早餐。',
  photos: [
    'https://ilaninn.yilantravel.net/images/photo/1.jpg',
    'https://ilaninn.yilantravel.net/images/photo/2.jpg',
    'https://ilaninn.yilantravel.net/images/photo/3.jpg',
    'https://ilaninn.yilantravel.net/images/photo/5.jpg',
    'https://ilaninn.yilantravel.net/images/photo/7.jpg',
    'https://ilaninn.yilantravel.net/images/photo/9.jpg',
    'https://ilaninn.yilantravel.net/images/photo/10.jpg'
  ],
  wifi: true,
  refrigerator: true,
  babyBath: true,
  garden: true,
  parking: true,
  coffee: true,
  diningArea: true,
  kitchen: true,
  cctv: true,
  fireExtinguisher: true,
  smokeDetector: true,
  toiletries: true,
  rating: 4.9,
  type: '獨棟',
  pay_weight: 95,
  // 加上「業者直收」專用銀行帳戶資料，供前端付款頁面抓取展示
  bankName: '臺灣銀行',
  bankCode: '004',
  branchCode: '0018',
  accountNo: '004001812345',
  accountName: '宜蘭行館 (18人包棟)',
  roomDetails: [
    {
      type: '一樓孝親雙人套房',
      price: 3000,
      maxPeople: 2,
      weekdayPrice: 3000,
      weekendPrice: 5000,
      bedding: '一大床',
      description: '一樓方便進出，適合年長長輩之孝親客房，安靜舒適。',
      photos: ['https://ilaninn.yilantravel.net/images/room/1/1.jpg'],
      admin_weight: 5,
      is_vip_list: false
    },
    {
      type: '蜜月雙人套房',
      price: 3500,
      maxPeople: 2,
      weekdayPrice: 3500,
      weekendPrice: 5500,
      bedding: '豪華雙人床',
      description: '浪漫雅緻設計，寬敞獨立衛浴與採光，適合情侶或夫妻入住。',
      photos: ['https://ilaninn.yilantravel.net/images/room/2/1.jpg'],
      admin_weight: 5,
      is_vip_list: false
    },
    {
      type: '商務四人套房',
      price: 5000,
      maxPeople: 4,
      weekdayPrice: 5000,
      weekendPrice: 7500,
      bedding: '兩大床',
      description: '採光優良，提供給家庭或商務差旅親友最完美的休憩空間。',
      photos: ['https://ilaninn.yilantravel.net/images/room/3/1.jpg'],
      admin_weight: 5,
      is_vip_list: false
    },
    {
      type: '六人房-A',
      price: 7000,
      maxPeople: 6,
      weekdayPrice: 7000,
      weekendPrice: 10000,
      bedding: '三大床',
      description: '寬敞景觀大空間，視野極佳，適合死黨好友、全家出遊聚會。',
      photos: ['https://ilaninn.yilantravel.net/images/room/4/1.jpg'],
      admin_weight: 5,
      is_vip_list: false
    },
    {
      type: '六人房-B',
      price: 7000,
      maxPeople: 6,
      weekdayPrice: 7000,
      weekendPrice: 10000,
      bedding: '三大床',
      description: '精心裝潢，悠閒包棟享受，溫馨明亮，讓您有賓至如歸之感。',
      photos: ['https://ilaninn.yilantravel.net/images/room/5/1.jpg'],
      admin_weight: 5,
      is_vip_list: false
    }
  ]
};

async function update() {
  console.log('🚀 開始將宜蘭行館資料更新至正確的後台編號 ,YL_0990, ...');
  const docRef = doc(db, 'bandbs', ',YL_0990,');
  await updateDoc(docRef, updatedData);
  console.log('✅ 宜蘭行館正確後台編號 ,YL_0990, 資料更新成功！');
  process.exit(0);
}

update().catch(err => {
  console.error('❌ 更新失敗:', err);
  process.exit(1);
});
