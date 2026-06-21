// Central minimal type definitions for compilation

export enum UserRole {
  USER = "user",
  OPERATOR = "operator",
  ADMIN = "admin",
  SUPER_BOSS = "admin_super_boss",
  READONLY_ADMIN = "readonly_admin",
}

export enum BookingStatus {
  PENDING = "pending",
  CONFIRMED = "confirmed",
  CANCELLED = "cancelled",
  COMPLETED = "completed",
}

export type BAndB = {
  id: string;
  name: string;
  region?: string;
  roomDetails?: any[];
  blockedDates?: string[];
  icalUrl?: string;
  calendarLink?: string;
  lastCalendarSyncAt?: string;
  syncStatus?: string;
  [key: string]: any;
};

export type Booking = {
  id?: string;
  bAndBId?: string;
  roomId?: string;
  roomType?: string;
  userName?: string;
  userEmail?: string;
  checkIn?: string;
  checkOut?: string;
  total?: number;
  status?: BookingStatus | string;
  createdAt?: any;
  completedAt?: any;
  [key: string]: any;
};

export type Lead = {
  id?: string;
  name?: string;
  email?: string;
  createdAt?: any;
  [key: string]: any;
};

export type Category = { id: string; name: string };
export type Vendor = { id: number; name: string; isActive?: boolean };
export type Announcement = { id?: string; content?: string };

export type UserProfile = {
  uid: string;
  email: string;
  role: UserRole;
  isAdmin?: boolean;
  claimedBAndBIds?: string[];
};

export type PatrolEvidence = {
  id: string;
  timestamp: string;
  externalPlatform: string;
  externalPrice: number;
  platformPrice: number;
  screenshotUrl: string;
  watermarkText?: string;
  [key: string]: any;
};

export default {};
