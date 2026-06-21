const admin = require("firebase-admin");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || "C:/Users/USER/Downloads/project-b4d5f9ea-c2a0-4ddd-a1b-firebase-adminsdk-fbsvc-721607bf95.json";
const serviceAccount = require(serviceAccountPath);
const dotenv = require('dotenv');
const path = require('path');

// 1. 環境初始化
dotenv.config({ path: path.join(__dirname, '../.env') });
if (!admin.apps.length) {
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
}
const db = admin.firestore();
const genAI = new GoogleGenerativeAI(process.env.VITE_GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

/**
 * AI 靈魂重寫邏輯 (The Soul Rewriter)
 */
async function generateAIPromotion(bnbName, region, rawRating) {
  const prompt = `
    你現在是「YilanStay 宜蘭民宿平台」的首席文案官。
    宜蘭是個有溫度的好名聲。我們追求在地人、有共鳴的推薦。
    
    請針對以下民宿進行行銷重構：
    民宿名稱：${bnbName}
    所在地點：宜蘭縣${region}
    Google 評分：${rawRating}
    
    【回傳格式要求 (純 JSON，不要有任何 Markdown 背景或說明)】
    {
      "title": "震撼眼球的導購標題",
      "soul_desc": "100字內在地人語氣的推薦短文",
      "mj_prompt": "給 Midjourney 用的高階精緻場景提示詞 (英文)",
      "hashtags": ["關鍵字1", "關鍵字2", ...]
    }
  `;

  try {
    const result = await model.generateContent(prompt);
    let text = result.response.text();
    
    // 更強健的 JSON 提取邏輯
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("AI 回傳內容不包含有效的 JSON 格式");
    }
    
    const cleanJson = jsonMatch[0];
    return JSON.parse(cleanJson);
  } catch (e) {
    console.error(`AI 轉化失敗 [${bnbName}]:`, e.message);
    throw e; // 拋出錯誤以便外部 handle
  }
}

/**
 * 增長引擎執行緒
 */
async function startGrowthEngine() {
  console.log("🔥 YilanStay Growth Engine v3.0 啟動中...");
  
  // 抓取未優化的原始資料
  const snapshot = await db.collection('bb_listings_unregistered')
    .where('ai_optimized', '!=', true)
    .limit(20)
    .get();

  // 手動過濾失敗過多次的 (防止毒藥資料導致死循環)
  const availableDocs = snapshot.docs.filter(doc => (doc.data().ai_error_count || 0) < 3);

  if (availableDocs.length === 0) {
    console.log("✨ 暫無新資料（或剩餘資料失敗次數過多）。");
    return;
  }

  console.log(`📡 發現 ${availableDocs.length} 筆待優化數據，準備進入 AI 轉化隧道...`);

  for (const doc of availableDocs) {
    const bnb = doc.data();
    console.log(`>>> 優化中: ${bnb.name} (${bnb.region})`);

    try {
      const assets = await generateAIPromotion(bnb.name, bnb.region, bnb.rating);

      if (assets) {
        await doc.ref.update({
          marketing_title: assets.title,
          marketing_desc: assets.soul_desc,
          mj_prompt: assets.mj_prompt,
          hashtags: assets.hashtags,
          ai_optimized: true,
          ai_error_log: admin.firestore.FieldValue.delete(), // 成功則移除錯誤紀錄
          optimized_at: admin.firestore.FieldValue.serverTimestamp()
        });
        console.log(`✅ [${bnb.name}] 已完成靈魂重寫並存檔。`);
      }
    } catch (err) {
      console.warn(`⚠️ [${bnb.name}] 跳過優化，原因: ${err.message}`);
      await doc.ref.update({
        ai_error_count: admin.firestore.FieldValue.increment(1),
        ai_last_error: err.message,
        last_attempt_at: admin.firestore.FieldValue.serverTimestamp()
      });
    }

    // 防頻率限制
    await new Promise(r => setTimeout(r, 800));
  }

  console.log("🏁 本次增長巡邏結束。");
  process.exit(0);
}

startGrowthEngine().catch(console.error);
