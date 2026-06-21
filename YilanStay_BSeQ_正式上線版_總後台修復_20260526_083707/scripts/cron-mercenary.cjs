const cron = require("node-cron");
const { runMercenaryEnrichment } = require("./mercenary-engine.cjs");

// 1. 定時點火：每 60 分鐘 (每小時整點)
cron.schedule("0 * * * *", async () => {
  console.log(`\n⏰ [${new Date().toLocaleString()}] 執行長指令：每小時 50 筆徵信循環開始點火！`);
  try {
    await runMercenaryEnrichment();
    console.log(`✅ [${new Date().toLocaleString()}] 循環任務成功完工。`);
  } catch (err) {
    console.error(`❌ [${new Date().toLocaleString()}] 引擎運轉異常: ${err.message}`);
  }
});

console.log("🔥 YilanStay 閃光徵信定時服務已啟動...");
console.log("📍 設定為：每小時精準點火一次，每次 50 筆。");

// 2. 啟動即刻執行第一波 (供測試)
console.log("🚀 [即刻點火] 執行長要求優先啟動第一波試運行...");
runMercenaryEnrichment().then(() => {
  console.log("🏁 第一波 50 筆徵信測試完工，系統進入背景定時模式。");
}).catch(console.error);
