const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const Papa = require('papaparse');

// 🚀 統師指定的絕對路徑 (防止目錄錯誤)
const SERVICE_ACCOUNT_PATH = 'C:/Users/USER/Downloads/project-b4d5f9ea-c2a0-4ddd-a1b-firebase-adminsdk-fbsvc-7ecdf8cde4.json';
const OFFICIAL_CSV_PATH = 'C:/Users/USER/Downloads/2026_3_17_database_center.csv';
const GOOGLE_MAPS_API_KEY = "AIzaSyDMddo9dE-u6SX_dRKNcd8ZHAfGAFqTK-Y";

// 初始化 Firebase Admin
const serviceAccount = JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_PATH, 'utf8'));
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

/**
 * 核心入庫引擎 V3
 */
async function startIngestionV3() {
  console.log("🌟 [START] YilanStay 統一入庫引擎 V3 啟動...");
  
  try {
    // 讀取官方 CSV (使用 papaparse)
    const csvData = fs.readFileSync(OFFICIAL_CSV_PATH, 'utf8');
    const parseResult = Papa.parse(csvData, { header: true, skipEmptyLines: true });
    const officialList = parseResult.data;
    console.log(`📊 載入官方名冊：${officialList.length} 筆`);

    const resultStats = { total: 0, matched: 0, new: 0, error: 0 };

    for (const item of officialList) {
      const name = item['民宿名稱'] || item['Property Name'];
      if (!name) continue;

      console.log(`🔍 正在處理：${name}...`);
      
      // 1. Google Places 搜尋與富集
      const placeData = await fetchGooglePlaceDetails(name);
      
      const bnbData = {
        name: name.trim(),
        region: item['行政區'] || placeData.region || "宜蘭市",
        address: item['地址'] || placeData.address || "",
        contactPhone: item['電話'] || placeData.phone || "",
        website: placeData.website || "",
        isLegal: true, // 來自官方 CSV 必為合法
        isClaimed: false,
        source: "official_csv_enriched",
        lastUpdatedAt: admin.firestore.FieldValue.serverTimestamp()
      };

      // 2. 存入 Firestore
      await db.collection('bandbs').add(bnbData);
      
      resultStats.total++;
      resultStats.matched++;
      console.log(`✅ [SUCCESS] ${name} 已入庫 (合法)`);
    }

    console.log("\n🏁 [FINISHED] 入庫任務完成！");
    console.log(JSON.stringify(resultStats, null, 2));
    process.exit(0);

  } catch (error) {
    console.error("❌ [FATAL ERROR]:", error);
    process.exit(1);
  }
}

/**
 * 調用 Google Places API 獲取詳細資訊
 */
async function fetchGooglePlaceDetails(name) {
  try {
    const searchUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(name + " 宜蘭民宿")}&key=${GOOGLE_MAPS_API_KEY}&language=zh-TW`;
    const response = await axios.get(searchUrl);
    
    if (response.data.results && response.data.results.length > 0) {
      const place = response.data.results[0];
      return {
        address: place.formatted_address,
        phone: place.formatted_phone_number || "",
        rating: place.rating,
        googlePlaceId: place.place_id
      };
    }
    return {};
  } catch (err) {
    console.error(`⚠️ API 抓取錯誤 (${name}):`, err.message);
    return {};
  }
}

startIngestionV3();
