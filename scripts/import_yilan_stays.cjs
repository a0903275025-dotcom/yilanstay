const admin = require('firebase-admin');
const serviceAccount = require('C:\\Users\\USER\\Downloads\\project-b4d5f9ea-c2a0-4ddd-a1b-firebase-adminsdk-fbsvc-721607bf95.json');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

const yilanDistricts = [
  '宜蘭市', '羅東鎮', '礁溪鄉', '頭城鎮', '蘇澳鎮', 
  '冬山鄉', '五結鄉', '三星鄉', '壯圍鄉', '員山鄉', 
  '大同鄉', '南澳鄉'
];

const sampleBNBs = [
  { name: '宜蘭夢幻星空民宿', region: '礁溪鄉', address: '宜蘭縣礁溪鄉大忠路 101 號', phone: '03-9881234', category: '兩人房', price: 2800, rating: 4.8, isLegal: true, type: '溫馨房型' },
  { name: '冬山好日光宿', region: '冬山鄉', address: '宜蘭縣冬山鄉三奇路 55 號', phone: '03-9556789', category: '包棟民宿', price: 12000, rating: 4.9, isLegal: true, type: '獨棟' },
  { name: '羅東林場小築', region: '羅東鎮', address: '宜蘭縣羅東鎮中正北路 88 號', phone: '03-9541122', category: '特色民宿', price: 3500, rating: 4.7, isLegal: true, type: '復古風格' },
  { name: '頭城浪花一朵朵', region: '頭城鎮', address: '宜蘭縣頭城鎮濱海路二段 20 號', phone: '03-9775566', category: '四人房', price: 5200, rating: 4.6, isLegal: true, type: '海景房' },
  { name: '蘇澳港灣秘境', region: '蘇澳鎮', address: '宜蘭縣蘇澳鎮蘇東中路 1 號', phone: '03-9963344', category: '特色民宿', price: 4200, rating: 4.5, isLegal: true, type: '港景視野' },
  { name: '三星青蔥之鄉', region: '三星鄉', address: '宜蘭縣三星鄉上將路三段 10 號', phone: '03-9892233', category: '兩人房', price: 2600, rating: 4.4, isLegal: true, type: '田園風格' },
  { name: '員山山水吟', region: '員山鄉', address: '宜蘭縣員山鄉溫泉路 120 號', phone: '03-9227788', category: '所有民宿', price: 3200, rating: 4.7, isLegal: true, type: '山景套房' },
  { name: '壯圍黃金海岸', region: '壯圍鄉', address: '宜蘭縣壯圍鄉壯濱路一段 500 號', phone: '03-9381111', category: '四人房', price: 4800, rating: 4.3, isLegal: true, type: '近海灘' },
  { name: '大同雲海之巔', region: '大同鄉', address: '宜蘭縣大同鄉太平山路 200 號', phone: '03-9801234', category: '特色民宿', price: 5500, rating: 4.9, isLegal: true, type: '高山景觀' },
  { name: '南澳蘇花驛站', region: '南澳鄉', address: '宜蘭縣南澳鄉蘇花路二段 300 號', phone: '03-9984455', category: '兩人房', price: 2200, rating: 4.1, isLegal: true, type: '便捷驛站' }
];

// 擴展為 100 筆數據 (隨機組合)
const fullList = [];
for (let i = 0; i < 100; i++) {
  const base = sampleBNBs[i % sampleBNBs.length];
  fullList.push({
    ...base,
    id: `yilan_stay_auto_${i}`,
    name: `${base.name}_${i + 1}`,
    priority: Math.floor(Math.random() * 100),
    pay_weight: Math.floor(Math.random() * 50),
    imageUrl: `https://picsum.photos/seed/yilan${i}/800/600`
  });
}

async function importData() {
  console.log('🚀 開始導入宜蘭合法業者數據...');
  const batch = db.batch();
  
  fullList.forEach(bnb => {
    const ref = db.collection('bandbs').doc(bnb.id);
    batch.set(ref, bnb);
  });

  await batch.commit();
  console.log('✅ 成功導入 100 筆宜蘭合法業者！');
  process.exit(0);
}

importData().catch(err => {
  console.error('❌ 導入失敗:', err);
  process.exit(1);
});
