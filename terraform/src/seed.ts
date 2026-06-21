import { collection, getDocs, addDoc } from 'firebase/firestore';
import { db } from './firebase';

const SAMPLE_BB = [
  {
    name: "礁溪雲端溫泉民宿",
    address: "宜蘭縣礁溪鄉溫泉路123號",
    isLegal: true,
    isClaimed: true,
    isDistrictTop: true, // 行政區首選 (Priority 1)
    price: 3200,
    description: "頂樓景觀溫泉，俯瞰蘭陽平原。合法登記，品質保證。",
    images: ["https://picsum.photos/seed/jiaoxi1/1200/800"],
    rankingScore: 98,
    commissionRate: 0.1,
    location: { lat: 24.829, lng: 121.770 },
    isAvailable: true,
    priority: 1
  },
  {
    name: "礁溪活力別墅",
    address: "宜蘭縣礁溪鄉大忠路",
    isLegal: true,
    isClaimed: true,
    isAdPriority: true, // 廣告優先 (Priority 2)
    price: 2500,
    description: "現代簡約風格，交通便利。精選推薦房源。",
    images: ["https://picsum.photos/seed/jiaoxi2/1200/800"],
    rankingScore: 85,
    commissionRate: 0.1,
    location: { lat: 24.832, lng: 121.765 },
    isAvailable: true,
    priority: 2
  },
  {
    name: "礁溪小徑民宿",
    address: "宜蘭縣礁溪鄉",
    isLegal: true,
    isClaimed: true,
    price: 2000,
    description: "溫馨平價入住，近市中心。五星好評 (Priority 3)。",
    images: ["https://picsum.photos/seed/jiaoxi3/1200/800"],
    rankingScore: 99, // 高評分
    commissionRate: 0.1,
    location: { lat: 24.830, lng: 121.772 },
    isAvailable: true,
    priority: 3
  },
  {
    name: "羅東夜市小棧",
    address: "宜蘭縣羅東鎮民權路45號",
    isLegal: true,
    isClaimed: true,
    price: 1800,
    description: "步行3分鐘即達羅東夜市，交通便利，平價首選。",
    images: ["https://picsum.photos/seed/luodong1/1200/800"],
    rankingScore: 88,
    commissionRate: 0.1,
    location: { lat: 24.676, lng: 121.768 },
    isAvailable: true,
    priority: 4
  }
];

const SAMPLE_CATEGORIES = [
  { name: '兩人房', color: 'emerald', order: 1 },
  { name: '四人房', color: 'cyan', order: 2 },
  { name: '包棟', color: 'violet', order: 3 },
  { name: '特色民宿', color: 'amber', order: 4 },
  { name: '寵物友善', color: 'rose', order: 5 },
];

export async function seedData() {
  const querySnapshot = await getDocs(collection(db, 'bandbs'));
  if (querySnapshot.empty) {
    console.log("Seeding sample B&B data...");
    for (const bb of SAMPLE_BB) {
      await addDoc(collection(db, 'bandbs'), bb);
    }
    
    // Seed initial marquee
    await addDoc(collection(db, 'announcements'), {
      content: "宜蘭優質民宿保證最低價，希望給每位旅客感受到宜蘭的溫度",
      isActive: true,
      type: "marquee"
    });
    
    // Seed initial categories
    console.log("Seeding initial categories...");
    for (const cat of SAMPLE_CATEGORIES) {
      await addDoc(collection(db, 'categories'), cat);
    }
    
    console.log("Seeding complete.");
  }
}
