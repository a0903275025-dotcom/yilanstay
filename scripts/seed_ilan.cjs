const admin = require('firebase-admin');
const serviceAccount = require('C:\\Users\\USER\\Downloads\\project-b4d5f9ea-c2a0-4ddd-a1b-firebase-adminsdk-fbsvc-721607bf95.json');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

const ilanInn = {
  id: 'ilan_inn',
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
  ownerEmail: ',a0803275025@gmail.com,',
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
  trackingId: ',a0803275025@gmail.com,',
  createdAt: new Date().toISOString(),
  contactEmail: 'a0803275025@gmail.com',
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

async function seed() {
  console.log('🚀 開始將宜蘭行館寫入資料庫...');
  await db.collection('bandbs').doc(ilanInn.id).set(ilanInn);
  console.log('✅ 宜蘭行館建檔成功！');
  
  // 為業者建立或更新後台權限
  console.log('🚀 開始為業主建立或更新專屬業者後台管理權限...');
  // 業主的 userId 不一定已知，但我們可以搜尋 users 集合，若存在 email 為 a0803275025@gmail.com 的用戶，則更新其 claimedBAndBIds 包含 ilan_inn。
  const userSnapshot = await db.collection('users').where('email', '==', 'a0803275025@gmail.com').get();
  if (!userSnapshot.empty) {
    for (const doc of userSnapshot.docs) {
      const userData = doc.data();
      const claimed = userData.claimedBAndBIds || [];
      if (!claimed.includes('ilan_inn')) {
        claimed.push('ilan_inn');
      }
      await db.collection('users').doc(doc.id).update({
        role: userData.role === 'admin_super_boss' ? 'admin_super_boss' : 'operator',
        claimedBAndBIds: claimed
      });
      console.log(`✅ 已為現有用戶 ${doc.id} (${userData.email}) 更新權限，包含 ilan_inn`);
    }
  } else {
    // 建立一個新帳戶佔位符，待其使用該 email 登入時會自動繼承
    console.log('ℹ️ 未在 users 集合中找到 email 為 a0803275025@gmail.com 的用戶，這將在該用戶登入時透過 AppContext.tsx 的 auth 回呼自動處理。');
  }

  process.exit(0);
}

seed().catch(err => {
  console.error('❌ 建檔失敗:', err);
  process.exit(1);
});
