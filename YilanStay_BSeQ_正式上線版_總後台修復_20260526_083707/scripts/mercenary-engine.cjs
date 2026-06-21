const admin = require("firebase-admin");
const puppeteer = require("puppeteer");
const axios = require("axios");
const serviceAccount = require("../serviceAccountKey.json");

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}
const db = admin.firestore();

const GOOGLE_MAPS_API_KEY = "AIzaSyCXbeB4x7g3oTEmne637SorSX9Yxxf0wTk";
const BATCH_SIZE = 50;

async function scrapeWebsite(url) {
  if (!url || url === "N/A" || url.includes("social") || url === "見網站") return {};
  let browser;
  try {
    browser = await puppeteer.launch({ headless: "new" });
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: "networkidle2", timeout: 20000 });
    const content = await page.content();
    const emailMatch = content.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    const lineMatch = content.match(/line\.me\/ti\/p\/[a-zA-Z0-9_-]+/) || content.match(/LINE\s?ID[:：]\s?([a-zA-Z0-9._-]+)/i);
    return {
      email: emailMatch ? emailMatch[0] : null,
      line_id: lineMatch ? (Array.isArray(lineMatch) ? lineMatch[1] || lineMatch[0] : lineMatch) : null
    };
  } catch (e) {
    return {};
  } finally {
    if (browser) await browser.close();
  }
}

async function runMercenaryEnrichment() {
  console.log(`\n--- ⚔️ 閃光徵信啟動 v2.5 (50 筆存檔制) ---`);
  
  const collections = ["bandbs", "bb_listings_unregistered"];
  let processedCount = 0;

  for (const collName of collections) {
    if (processedCount >= BATCH_SIZE) break;

    console.log(`📡 正在掃描集合 [${collName}]...`);
    
    // 🔥 精準過濾：只抓取尚未完成且尚未失敗的資料 (避免重複碰壁)
    const snapshot = await db.collection(collName)
      .where("enrichment_status", "!=", "completed")
      .limit(100)
      .get();
    
    // 過濾掉因為 "!=" 限制而無法篩選的 logic
    const docsToProcess = snapshot.docs.filter(doc => {
      const data = doc.data();
      return !data.enrichment_status || data.enrichment_status !== "completed";
    });

    console.log(`🔎 集合 [${collName}] 發現 ${docsToProcess.length} 筆潛在待處理目標。`);

    for (const doc of docsToProcess) {
      if (processedCount >= BATCH_SIZE) break;
      
      const data = doc.data();
      console.log(`>>> 執行偵訊 [${processedCount + 1}/${BATCH_SIZE}]: ${data.name}...`);
      
      let enrichedData = { ...data };
      try {
        // 1. Google Places 深度補全 (電話/官網)
        const searchUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(data.name + " " + (data.region || ""))}&key=${GOOGLE_MAPS_API_KEY}`;
        const searchRes = await axios.get(searchUrl);
        
        if (searchRes.data.results?.[0]) {
          const detailUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${searchRes.data.results[0].place_id}&fields=formatted_phone_number,website,place_id&key=${GOOGLE_MAPS_API_KEY}`;
          const detailRes = await axios.get(detailUrl);
          const detail = detailRes.data.result;
          enrichedData.phone = detail?.formatted_phone_number || data.phone || "";
          enrichedData.website = detail?.website || data.website || "";
          enrichedData.place_id = detail?.place_id || data.place_id || "";
        }

        // 2. 官網深度爬蟲 (Email/LINE)
        if (enrichedData.website && enrichedData.website !== "" && enrichedData.website !== "見網站") {
          const contacts = await scrapeWebsite(enrichedData.website);
          enrichedData.ownerEmail = contacts.email || data.ownerEmail || "";
          enrichedData.line_id = contacts.line_id || data.line_id || "";
        }

        // 3. 品質檢查：若電話與 Email 依然均無，則剔除空殼
        const finalPhone = (enrichedData.phone || "").replace(/\s/g, "");
        const finalEmail = (enrichedData.ownerEmail || "").trim();

        if (!finalPhone && !finalEmail) {
          console.warn(`🗑️ [淘汰] ${data.name}: 連任何聯絡窗口都沒有，剔除空殼。`);
          await doc.ref.delete();
        } else {
          // 4. 強制存檔 (強制包裹為 ,ID, 格式)
          await doc.ref.update({
            id: `,${doc.id},`,
            phone: enrichedData.phone || "",
            ownerEmail: enrichedData.ownerEmail || "",
            line_id: enrichedData.line_id || "",
            website: enrichedData.website || "",
            enrichment_status: "completed",
            last_policed_at: admin.firestore.FieldValue.serverTimestamp()
          });
          console.log(`✅ [存檔成功] ${data.name}`);
        }
        
        processedCount++;
      } catch (err) {
        console.error(`❌ [異常中斷] ${data.name}: ${err.message}`);
        // 標記失敗，避免死循環
        await doc.ref.update({ enrichment_status: "failed", error_log: err.message });
      }
    }
  }

  console.log(`🏁 任務結束：本次點火處理 ${processedCount} 筆，系統已進入背景守護模式。`);
}

module.exports = { runMercenaryEnrichment };

if (require.main === module) {
  runMercenaryEnrichment().then(() => process.exit(0)).catch(err => {
    console.error(err);
    process.exit(1);
  });
}
