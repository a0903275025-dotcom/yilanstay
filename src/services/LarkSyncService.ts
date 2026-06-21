import { db } from "../firebase";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

function warnWrite(action: string): void {
  console.warn("[FRONTEND WRITE DETECTED]", action);
}

/**
 * LarkSyncService - 負責宜蘭之星 2.0 與飛書 Bitable 的數據對齊
 */
export class LarkSyncService {
  // 統帥提供的飛書 Bitable APP TOKEN
  private static APP_TOKEN = "I9TLbxfc1aNRKQspPSfjj07Sptb";
  private static TABLE_ID = "tbl_your_table_id"; // 需從 metadata 獲取

  /**
   * 啟動全方位同步任務
   */
  static async syncLarkToFirestore() {
    console.log("🔄 LarkSyncService: 啟動同步任務...");

    try {
      // 1. 獲取 Lark Tenant Access Token (需後端轉發或 Cloud Functions，此處為前端串接架構)
      const token = await this.getTenantAccessToken();
      if (!token) throw new Error("無法獲取飛書授權");

      // 2. 抓取 Bitable 紀錄
      const records = await this.fetchBitableRecords(token);
      console.log(`📥 成功從飛書抓取 ${records.length} 筆紀錄`);

      // 3. 執行數據對齊與入庫
      let updateCount = 0;
      for (const record of records) {
        const f = record.fields as any;
        const name = f["民宿名稱"] || f["Property Name"];
        if (!name) continue;

        // 檢查是否存在於 Firestore
        const bnbRef = collection(db, "bandbs");
        const q = query(bnbRef, where("name", "==", name.trim()));
        const snapshot = await getDocs(q);

        const bnbData = {
          name: name.trim(),
          contactPhone: f["電話"] || f["Phone"] || "",
          ownerEmail: f["Email"] || "",
          region: f["行政區"] || f["Region"] || "宜蘭市",
          isLegal: f["合法狀態"] === "合法" || f["Status"] === "Legal",
          lastSyncAt: serverTimestamp(),
          source: "lark_bitable_sync",
        };

        if (snapshot.empty) {
          // 新增
          const newDoc = doc(bnbRef);
          warnWrite("updateDoc / addDoc / setDoc");
          await setDoc(newDoc, { ...bnbData, createdAt: serverTimestamp() });
        } else {
          // 更新聯絡資訊 (不破壞既有 ID)
          const existingId = snapshot.docs[0].id;
          warnWrite("updateDoc / addDoc / setDoc");
          await setDoc(doc(db, "bandbs", existingId), bnbData, { merge: true });
        }
        updateCount++;
      }

      return { success: true, count: updateCount };
    } catch (error) {
      console.error("❌ 同步失敗:", error);
      throw error;
    }
  }

  private static async getTenantAccessToken() {
    // ⚠️ 警告：前端直接呼叫會觸發 CORS，此處應配合後端專屬代理
    // 目前使用模擬回傳，等待統帥提供正式 App ID/Secret
    return "mock_token_for_now";
  }

  private static async fetchBitableRecords(token: string) {
    // 模擬飛書數據格式
    return [
      {
        fields: {
          民宿名稱: "星空測試民宿",
          電話: "0912345678",
          行政區: "礁溪鄉",
          合法狀態: "合法",
        },
      },
    ];
  }
}
