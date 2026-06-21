import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import fs from "fs";

// 讀取 Firebase 設定
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const config = require("./firebase-applet-config.json");

const app = initializeApp(config);
const db = getFirestore(app);

async function downloadCleanData() {
  console.log("🔄 開始從資料庫下載民宿資料...");
  
  try {
    const snapshot = await getDocs(collection(db, "bandbs"));
    const cleanData = [];
    let skippedCount = 0;
    
    snapshot.forEach(doc => {
      const data = doc.data();
      // 過濾掉名稱結尾包含「_數字」的錯誤資料 (例如：冬山好日光宿_32)
      if (data.name && data.name.match(/_\d+$/)) {
        skippedCount++;
      } else {
        cleanData.push({
          id: doc.id,
          name: data.name,
          region: data.region,
          price: data.price,
          category: data.category,
          isLegal: data.isLegal,
          contactPhone: data.contactPhone || "",
          ownerEmail: data.ownerEmail || "",
          commissionRate: data.commissionRate,
        });
      }
    });

    // 寫入 JSON 檔案
    fs.writeFileSync("民宿乾淨資料.json", JSON.stringify(cleanData, null, 2), "utf8");
    
    console.log("✅ 下載完成！");
    console.log(`📁 成功保留了 ${cleanData.length} 筆乾淨資料。`);
    console.log(`🗑️ 已自動過濾掉 ${skippedCount} 筆帶有 _數字 尾碼的測試資料。`);
    console.log("請檢查專案資料夾中的「民宿乾淨資料.json」");
    
    process.exit(0);
  } catch (error) {
    console.error("❌ 下載時發生錯誤:", error);
    process.exit(1);
  }
}

downloadCleanData();
