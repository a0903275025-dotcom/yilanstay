import OpenAI from "openai";

import { db } from "../firebase";
import {
  collection,
  addDoc,
  serverTimestamp,
  getDocs,
  query,
  where,
} from "firebase/firestore";

function warnWrite(action: string): void {
  console.warn("[FRONTEND WRITE DETECTED]", action);
}

const openai = new OpenAI({
  apiKey: import.meta.env.VITE_OPENAI_API_KEY || "",
  dangerouslyAllowBrowser: true, // 僅限展示環境
});

/**
 * AI 核心大腦 (AI Brain Sentinel)
 * 負責全境情報攔截、風險判定與 ApexAds 推薦。
 */

// 1. 全境攔截：判定非法黑戶風險
export const analyzeIntelligenceRisk = async (rawText: string) => {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content:
            '你是一位專業的宜蘭民宿稽查員。請分析以下抓取的平台資訊，判斷是否疑似為「無證非法民宿」。判斷依據：缺乏證號、誘導私下交易（加LINE）、價格混亂。請回傳 JSON 格式：{ "isRisk": boolean, "reason": string, "confidence": number }',
        },
        { role: "user", content: rawText },
      ],
      response_format: { type: "json_object" },
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");

    // 若風險極高，存入情報庫
    if (result.isRisk) {
      warnWrite("updateDoc / addDoc / setDoc");
      await addDoc(collection(db, "illegal_intelligence"), {
        rawText,
        reason: result.reason,
        confidence: result.confidence,
        status: "疑似黑戶",
        createdAt: serverTimestamp(),
      });
    }

    return result;
  } catch (err) {
    console.error("AI Risk Analysis failed:", err);
    return null;
  }
};

// 1.1 批次處理：每 30 筆匯入倉庫一次
export const processIntelligenceBatch = async (items: string[]) => {
  const BATCH_SIZE = 30;
  const results = [];

  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    const batch = items.slice(i, i + BATCH_SIZE);
    console.log(
      `📦 正在處理批次 ${Math.floor(i / BATCH_SIZE) + 1} (${batch.length} 筆)...`,
    );

    const batchPromises = batch.map((text) => analyzeIntelligenceRisk(text));
    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults);

    // 匯入完成通知 (模擬或記錄)
    await logApiUsage("OpenAI_Crawler_Batch", "success");
  }

  return results;
};

// 2. ApexAds AI：根據搜尋意圖推薦「領航夥伴」
export const getApexAdsRecommendation = async (
  userQuery: string,
  availableVendors: any[],
) => {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content:
            "你是一位旅遊專家。根據旅客需求，從候選名單中挑選最適合的「領航夥伴」。優先推薦合法且評價高的。回傳推薦理由與一個最匹配的 ID。",
        },
        {
          role: "user",
          content: `旅客需求: ${userQuery}\n候選名單: ${JSON.stringify(availableVendors)}`,
        },
      ],
      response_format: { type: "json_object" },
    });

    return JSON.parse(response.choices[0].message.content || "{}");
  } catch (err) {
    return null;
  }
};

// 4. 宜蘭領航員志鴻兄：靈魂在地介紹 (Soul Endorsement)
export const generateSoulRecommendation = async (
  roomFeature: string,
  bnbName: string,
) => {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content:
            "你是一位宜蘭在地領航員「志鴻兄」。請以溫暖、內行、在地人的語氣，針對民宿房型特色生成 50 字內的介紹。禁止出現「廣告、推薦、特惠」等字眼。強調靈魂與溫度。",
        },
        { role: "user", content: `民宿: ${bnbName}, 特色: ${roomFeature}` },
      ],
    });

    return (
      response.choices[0].message.content ||
      "這間我有去過，很有溫度，水準不錯。"
    );
  } catch (err) {
    return "宜蘭在地良心推薦。";
  }
};

// 3. API 調用監控日報 (Security Alert)
export const logApiUsage = async (
  apiName: string,
  status: "success" | "error" | "suspicious",
) => {
  warnWrite("updateDoc / addDoc / setDoc");
  await addDoc(collection(db, "api_monitoring"), {
    apiName,
    status,
    domain: window.location.hostname,
    timestamp: serverTimestamp(),
  });
};
