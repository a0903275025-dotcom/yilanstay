/**
 * Gemini AI Service (Legacy/General)
 * Modernized with dynamic imports and safe initialization.
 */

let genAI: any = null;
const getGenAIInstance = async () => {
  if (!genAI) {
    // @ts-ignore
    const key = import.meta.env.VITE_GEMINI_API_KEY || "";
    if (!key) {
      console.warn("VITE_GEMINI_API_KEY is missing in gemini.ts");
      return null;
    }
    try {
      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      genAI = new GoogleGenerativeAI(key);
    } catch (e) {
      console.error("Gemini SDK Load Error:", e);
      return null;
    }
  }
  return genAI;
};

export interface SearchFilters {
  isLegal?: boolean;
  minPrice?: number;
  maxPrice?: number;
  location?: string;
  keywords?: string[];
  itinerary?: string;
  recommendation?: string;
  recommendedIds?: string[];
}

export async function getAISearchFilters(query: string, context?: any): Promise<SearchFilters> {
  try {
    const instance = await getGenAIInstance();
    if (!instance) return {};
    const model = instance.getGenerativeModel({ 
      model: "gemini-1.5-flash",
      generationConfig: { responseMimeType: "application/json" }
    });

    const prompt = `Translate the user query into search filters. Context: ${JSON.stringify(context || {})} query: ${query}`;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return JSON.parse(response.text() || "{}");
  } catch (e) {
    console.error("AI Filters Error:", e);
    return {};
  }
}

export async function getAIChatResponse(chatHistory: {role: string, name?: string, text: string}[]): Promise<string> {
  try {
    const instance = await getGenAIInstance();
    if (!instance) return "AI 影子管家忙碌中，請稍後再試。";
    const model = instance.getGenerativeModel({ model: "gemini-1.5-flash" });
    const prompt = `你是「Yilan Stay (宜蘭民宿整合平台)」的 AI 影子管家。對話紀錄：\n${chatHistory.map(msg => `${msg.name || msg.role}: ${msg.text}`).join('\n')}\nAI 影子管家:`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text() || "管家目前正在忙，請稍候。";
  } catch (e) {
    console.error("AI Chat Error:", e);
    return "連線出了點問題，請再說一次！";
  }
}
