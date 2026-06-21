/**
 * 宜蘭民宿平台全域常數配置
 * 最高底層法則：架構不變，邏輯鎖定
 */

export const OFFICIAL_DOMAIN_PUNY = 'xn--kpry57d';
export const OLD_DOMAIN_PUNY = 'xn--55qx5d';
export const OFFICIAL_URL = `https://yilanstay.${OFFICIAL_DOMAIN_PUNY}`;
export const OLD_URL = `https://yilanstay.${OLD_DOMAIN_PUNY}`;

export const YILAN_DISTRICTS = [
  '宜蘭市', '羅東鎮', '蘇澳鎮', '頭城鎮', '礁溪鄉', '壯圍鄉', '員山鄉', '冬山鄉', '五結鄉', '三星鄉', '大同鄉', '南澳鄉',
] as const;

export type YilanDistrict = typeof YILAN_DISTRICTS[number];
export const GTM_CONTAINER_ID = ''; 
export const formatTrackingId = (id: string | number): string => `,${id},`;

export const ECPayConfig = {
  MerchantID: '3493476', // 您的金庫代號已掛載
  ReturnURL: `${OFFICIAL_URL}/api/payment-callback`,
  ClientBackURL: `${OFFICIAL_URL}/`,
  generateRemark: (memberID: string) => formatTrackingId(memberID)
};
