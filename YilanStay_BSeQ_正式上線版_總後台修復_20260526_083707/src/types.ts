export enum UserRole {
  ADMIN = "admin",
  OPERATOR = "operator",
  TRAVELER = "traveler",
  COMMANDER = "commander",
  SUPER_BOSS = "admin_super_boss",
}

export enum BookingStatus {
  PENDING = "pending",
  CONFIRMED = "confirmed",
  CANCELLED = "cancelled",
}

export enum ClaimStatus {
  PENDING = "pending",
  APPROVED = "approved",
  REJECTED = "rejected",
}

export interface Violation {
  date: string;
  reason: string;
}

export interface PatrolEvidence {
  id: string;
  timestamp: string;
  externalPlatform: string;
  externalPrice: number;
  platformPrice: number;
  screenshotUrl: string;
  watermarkText: string;
}

export interface BAndB {
  id: string;
  name: string;
  description: string;
  address: string;
  region: string;
  category: string;
  price: number;
  weekdayPrice?: number;
  weekendPrice?: number;
  isLegal: boolean;
  source?: string;
  imageUrl: string;
  ownerEmail: string; // formatted as ,email@gmail.com,
  commissionRate: number;
  contactPhone: string;
  phone?: string;
  ownerUid?: string;
  claimedAt?: string;
  lastVerified?: string;
  isMarquee?: boolean;
  categories?: string[];
  isClaimed: boolean;
  priority: number;
  totalRooms: number;
  maxPeople: number;
  roomTypes: string[];
  lowestPriceGuaranteed?: boolean;
  warningCount?: number;
  verificationCode?: string;
  legalProofUrl?: string;
  trackingId?: string;
  createdAt?: string;
  contactEmail?: string;
  detailedDescription?: string;
  photos?: string[];
  mapUrl?: string;
  lat?: number;
  lng?: number;
  reviewCount?: number;
  popularity?: number;
  isSuspended?: boolean;
  isPermanentlySuspended?: boolean;
  violationCount?: number;
  suspensionReason?: string;
  suspensionEndDate?: string;
  violationHistory?: Violation[];
  roomDetails?: {
    type: string;
    price: number;
    maxPeople: number;
    weekdayPrice?: number;
    weekendPrice?: number;
    bedding?: string;
    description: string;
    amenities?: string[];
    photos?: string[];
    // 隱形權重控制
    admin_weight?: number; // 0-10
    is_vip_list?: boolean;
    ai_recommendation?: string; // 志鴻兄的在地推薦
  }[];
  isDistrictTop?: boolean;
  isAdPriority?: boolean;
  videos?: string[];
  // 設施清單 (最高指令：Booleans)
  wifi?: boolean;
  refrigerator?: boolean;
  babyBath?: boolean;
  garden?: boolean;
  stairs?: boolean;
  parking?: boolean;
  // 餐飲服務
  coffee?: boolean;
  diningArea?: boolean;
  restaurant?: boolean;
  kitchen?: boolean;
  orderService?: boolean;
  // 安全設施
  cctv?: boolean;
  fireExtinguisher?: boolean;
  smokeDetector?: boolean;
  // 服務項
  toiletries?: boolean;
  shuttleService?: boolean;
  // 進階媒體
  videoUrls?: string[]; // 支援多個影片
  patrolHistory?: PatrolEvidence[];
  coordinates?: { lat: number; lng: number };
  // 手動控盤與精英過濾
  is_premium_ad?: boolean;
  ad_message?: string;
  on_marquee?: boolean; // 是否獲准上跑馬燈
  rating?: number; // 評分 (如 4.8)
  type?: string; // 房型分類 (如 獨棟, 兩人房)
  pay_weight?: number; // 廣告權重 (0-100)
  // AI 增長引擎欄位
  marketing_title?: string;
  marketing_desc?: string;
  hashtags?: string[];
  ai_optimized?: boolean;
  // Elite Ten 與推薦追蹤
  is_elite_ten?: boolean;
  elite_weight?: number; // 1-10
  line_referral_url?: string;
  liff_id?: string;
}

export interface Booking {
  id?: string;
  bAndBId: string;
  userEmail: string;
  checkInDate: string;
  checkOutDate: string;
  totalAmount: number;
  depositAmount: number;
  commissionRate: number;
  commissionAmount: number;
  trackedUserId: string;
  status: string;
  paymentMethod: string;
  paidAt: string;
}

export interface Lead {
  id?: string;
  email?: string;
  phone?: string;
  name?: string;
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  name?: string;
  role: UserRole;
  isAdmin?: boolean; // 最高指令：明確區分管理員布林值
  claimedBAndBIds: string[];
}

export interface Message {
  id: string;
  bAndBId: string;
  senderId: string;
  trackedSenderId: string;
  senderName: string;
  content: string;
  timestamp: string;
  userEmail: string;
}

export interface PlatformSettings {
  announcement: string;
  topAnnouncement?: string;
  contactEmail: string;
  platformInfo: string;
  activeAdminChatWith?: string; // userId of the person the admin is currently chatting with
  activeAdminChatName?: string; // name of the person
  legalCommissionRate?: number;
  nonLegalCommissionRate?: number;
  isMaintenanceMode?: boolean;
  larkWebhookUrl?: string; // 飛書機器人對接
  larkSecret?: string;
}

export interface ClaimRequest {
  id?: string;
  bandbName: string;
  email: string;
  isLegal: boolean;
  status: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  order: number;
}

export interface Vendor {
  id: number;
  name: string;
  isActive: boolean;
  description?: string;
  region?: string;
}

export interface Announcement {
  id: string;
  content: string;
  type: "normal" | "warning" | "important";
  createdAt?: string;
  updatedAt?: string;
}

