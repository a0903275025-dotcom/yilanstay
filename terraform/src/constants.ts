/**
 * 宜蘭民宿平台全域常數配置
 * 最高底層法則：架構不變，邏輯鎖定
 */

// 正式網域 Punycode (.台灣)
export const OFFICIAL_DOMAIN_PUNY = 'xn--kpry57d';

// 舊網域 Punycode (.公司)
export const OLD_DOMAIN_PUNY = 'xn--55qx5d';

// 正式網址
export const OFFICIAL_URL = `https://yilanstay.${OFFICIAL_DOMAIN_PUNY}`;

// 舊網址 (僅供重定向偵測使用)
export const OLD_URL = `https://yilanstay.${OLD_DOMAIN_PUNY}`;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 12 行政區強制枚舉 (系統最高底層法則)
// 所有資料庫寫入必須使用此清單
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export const YILAN_DISTRICTS = [
  '宜蘭市',
  '羅東鎮',
  '蘇澳鎮',
  '頭城鎮',
  '礁溪鄉',
  '壯圍鄉',
  '員山鄉',
  '冬山鄉',
  '五結鄉',
  '三星鄉',
  '大同鄉',
  '南澳鄉',
] as const;

export type YilanDistrict = typeof YILAN_DISTRICTS[number];

// GTM Container ID
export const GTM_CONTAINER_ID = ''; // Removed to stop notifications

// 追蹤碼格式化工具函數 (前後加逗號 ,id,)
export const formatTrackingId = (id: string | number): string => `,${id},`;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 宜蘭民宿金流核心配置 - 志鴻兄專屬
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export const ECPayConfig = {
  MerchantID: '3493476', // 您的金庫代號已掛載
  ReturnURL: `${OFFICIAL_URL}/api/payment-callback`,
  ClientBackURL: `${OFFICIAL_URL}/`,
  
  // 核心追蹤邏輯：在備註 (Remark) 自動加入 ,會員ID,
  generateRemark: (memberID: string) => {
    return formatTrackingId(memberID); // 嚴格執行：ID 前後加上逗號，以便追踪
  }
};
