const admin = require("firebase-admin");
const https = require("https");
const serviceAccount = require("C:/Users/USER/Downloads/project-b4d5f9ea-c2a0-4ddd-a1b-firebase-adminsdk-fbsvc-7ecdf8cde4.json");

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}
const db = admin.firestore();

function parseDistrict(address) {
  const districts = ['宜蘭市', '羅東鎮', '蘇澳鎮', '頭城鎮', '礁溪鄉', '壯圍鄉', '員山鄉', '冬山鄉', '五結鄉', '三星鄉', '大同鄉', '南澳鄉'];
  for (const d of districts) {
    if (address.includes(d)) return d;
  }
  return "其他";
}

const DATA_URL = "https://opendataap2.e-land.gov.tw/resource/files/2024-12-09/d041179d289b8cd48ba7e0e0c1b973ed.json";

function getRequest(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = "";
      res.on("data", (chunk) => data += chunk);
      res.on("end", () => resolve(JSON.parse(data)));
    }).on("error", (err) => reject(err));
  });
}

async function importOfficialData() {
  console.log("📥 正在從官方平台獲取最新合法名冊...");
  try {
    const data = await getRequest(DATA_URL);
    console.log(`✅ 獲取成功，共 ${data.length} 筆業者資料。`);

    let count = 0;
    const batchSize = 400; // Firestore 批量上限處理
    
    for (const item of data) {
      const name = item["中文名稱"] || "未知民宿";
      const address = item["營業地址"] || "地址暫缺";
      const phone = item["電話或手機"] || "無聯絡電話";
      const regNo = item["民宿登記證核准編號"] || "無證號";
      const district = parseDistrict(address);
      
      // 構建標準化民宿物件 (確保無 undefined)
      const bnbData = {
        name: String(name),
        address: String(address),
        phone: String(phone),
        registrationNo: String(regNo),
        region: district,
        isLegal: true,
        status: String(item["經營現狀"] || "不明"),
        category: "官方認證合法民宿",
        price: 2500,
        imageUrl: "https://images.unsplash.com/photo-1544124499-58912cbddadf?q=80&w=800&auto=format&fit=crop",
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        source: "official_opendata"
      };

      // 檢查是否已存在
      const existing = await db.collection('bb_listings_legal')
        .where('name', '==', name)
        .limit(1)
        .get();

      if (existing.empty) {
        await db.collection('bb_listings_legal').add(bnbData);
        count++;
        if (count % 20 === 0) console.log(`已匯入 ${count} 筆官方數據...`);
      }
      
      if (count >= 200) break; // 增加到 200 筆
    }

    console.log(`\n🎉 任務達成！成功將 ${count} 筆「官方合法業者」分類入庫。`);
    process.exit(0);
  } catch (err) {
    console.error("❌ 匯入失敗:", err.message);
  }
}

importOfficialData();
