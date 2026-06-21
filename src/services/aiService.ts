import { BAndB } from "../types";

/**
 * AI Service for Yilan Stay - Refactored for Security & RAG
 * This service now calls a backend proxy to protect API keys.
 */

/**
 * AI-powered B&B search via Backend Proxy.
 * Strictly filters contexts for isLegal: true.
 */
export const searchBnbsWithAI = async (prompt: string, allBnbs: BAndB[]) => {
  try {
    // 最高指令 (RAG 架構落實)：強制僅撈取 isLegal: true 的業者資料作為上下文
    const legalBnbs = allBnbs.filter((b) => b.isLegal);

    const bnbContext = legalBnbs.map((bnb) => ({
      id: bnb.id,
      name: bnb.name,
      description: bnb.description,
      address: bnb.address,
      price: bnb.price,
      isDistrictTop: bnb.isDistrictTop, // 權重 Level 1 (管理員指定)
      isAdPriority: bnb.isAdPriority, // 權重 Level 2 (系統推廣)
      region: bnb.region,
      category: bnb.category,
    }));

    const systemInstruction = `
      你現在是「Yilan Stay 宜蘭民宿整合平台」的專業 AI 導遊（基於 RAG 架構）。
      你的任務是根據旅客需求，從提供的「官方合法民宿清單」中精準推薦。
      
      【權重排序最高指令 (嚴格執行階梯式權重)】
      1. 第一優先 - 旅客需求絕對主導：若旅客要求「包棟」、「寵物」、「地區」、「人數」、「預算」，你必須「首先」篩選出完全符合這些條件的民宿。
      2. 第二優先 - platform 權重 (在滿足旅客需求的前提下)：
         - 第一層級：isDistrictTop 為 true 的民宿。
         - 第二層級：isAdPriority 為 true 的民宿。
         - 第三層級：評分較高 (High Rating) 的業者。
      3. 數據源綁定：你「只能」推薦下方提供之 Context 中存在的民宿。嚴禁從自身知識庫編造。
      4. 合法性基礎：本清單已預先過濾，均為 isLegal: true 的優質合法業者。
      5. 地區匹配：若使用者提及地區，必須嚴格從 context 的 region 欄位匹配（如：礁溪鄉、羅東鎮）。

      【回傳格式】只回傳純 JSON。
      {
        "recommendationText": "推薦語 (繁體中文)，必須強調您是 Yilan Stay AI，且搜尋結果已按照「旅客需求、地區權重與評分」進行系統化優化推薦。",
        "recommendedIds": ["民宿ID按照上述權重階梯排列", ...]
      }
    `;

    // 最高指令：禁止前端直接呼叫 API 金鑰。改為呼叫後端 Gateway。
    // 模型已於 Gateway 升級至最新的 gemini-2.1-flash
    const response = await fetch("/api/ai/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: prompt,
        context: bnbContext,
        systemInstruction: systemInstruction,
      }),
    });

    if (!response.ok) {
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();

    const bnbIds: string[] = data.recommendedIds || [];
    const recommendedBnbs = bnbIds
      .map((id) => allBnbs.find((bnb) => bnb.id === id))
      .filter(Boolean) as BAndB[];

    return {
      text:
        data.recommendationText ||
        "根據官方推薦權重與您的需求，為您精選以下優質民宿。",
      bnbs: recommendedBnbs,
    };
  } catch (error) {
    console.error("AI Proxy Call Error:", error);
    // Fallback: Show a few legal ones
    return {
      text: "AI 智慧搜尋暫時由後端閘道守護中。已為您過濾出精選合法民宿，您也可以直接聯絡 LINE 客服。",
      bnbs: allBnbs.filter((b) => b.isLegal).slice(0, 3),
    };
  }
};

/**
 * AI-powered B&B discovery.
 * Scan for missing entries (Placeholder for future server-side crawler).
 */

export const discoverBnbs = async () => {
  console.log("AI Discovery (Server-side) initiated...");
  return [];
};

/**
 * Send a single message + history to Google Apps Script Web App.
 * The GAS WebApp is expected to read the request body { message, history }
 * and return JSON { reply: string }.
 */

export const sendAIMessage = async (
  message: string,
  history: { role: string; name?: string; text: string }[] = [],
): Promise<string> => {
  // Read Vite environment (typed via src/env.d.ts added to the project)
  const GAS_WEBAPP_URL = import.meta.env.VITE_GAS_WEBAPP_URL as
    | string
    | undefined;
  if (!GAS_WEBAPP_URL) {
    throw new Error("VITE_GAS_WEBAPP_URL is not defined in the environment");
  }
  // GAS WebApp URL must come from environment variable only (no hardcoded default)

  const res = await fetch(GAS_WEBAPP_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `GAS WebApp error: ${res.status} ${res.statusText} ${body}`,
    );
  }

  // Expecting JSON { reply: "..." }
  const data = await res.json();
  if (!data || typeof data.reply === "undefined") {
    throw new Error("Invalid response from GAS WebApp: missing reply field");
  }

  return data.reply;
};
