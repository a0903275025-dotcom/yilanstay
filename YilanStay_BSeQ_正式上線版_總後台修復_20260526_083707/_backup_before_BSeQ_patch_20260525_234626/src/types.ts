export enum UserRole {
  ADMIN = "admin",
  OPERATOR = "operator",
  TRAVELER = "traveler",
  COMMANDER = "commander",
  SUPER_BOSS = "admin_super_boss",
}

export enum BookingStatus {
  PENDING_PAYMENT = "pending_payment",
  PENDING_CONFIRM = "pending_confirm",
  CONFIRMED = "confirmed",
  COMPLETED = "completed",
  SETTLED = "settled",
  CANCELLED = "cancelled",
}

export enum ClaimStatus {
  PENDING = "pending",
  APPROVED = "approved",
  REJECTED = "rejected",
}

export interface Booking {
  id: string;
  bandbId: string;

  userEmail: string;
  userPhone?: string;

  checkInDate: string;
  checkOutDate: string;

  nights: number;

  totalAmount: number;

  depositAmount: number;
  balanceAmount: number;

  platformFee: number;
  ownerNet: number;

  status: BookingStatus;

  createdAt: number;

  paymentReportedAt?: number;
  confirmedAt?: number;
  completedAt?: number;

  settlementMonth?: string;

  locked?: boolean;
}

export interface BAndB {
  id: string;
  name: string;
  address: string;
  region: string;
  category: string;

  price: number;
  weekdayPrice?: number;
  weekendPrice?: number;

  isLegal: boolean;
  isClaimed: boolean;

  imageUrl: string;

  ownerEmail: string;
  contactPhone: string;

  commissionRate: number;

  totalRooms: number;
  maxPeople: number;

  roomTypes: string[];

  photos?: string[];
  videos?: string[];

  roomDetails?: {
    type: string;
    price: number;
    maxPeople: number;
    weekdayPrice?: number;
    weekendPrice?: number;
    bedding?: string;
    description: string;
    amenities?: string[];
  }[];
}

export interface UserProfile {
  uid: string;
  email: string;
  name?: string;
  role: UserRole;
  isAdmin?: boolean;
  claimedBAndBIds: string[];
}

export interface Message {
  id: string;
  bAndBId: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: string;
  userEmail: string;
}
