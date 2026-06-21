export enum BookingStatus {
  PENDING_PAYMENT = "pending_payment",
  PENDING_CONFIRM = "pending_confirm",
  CONFIRMED = "confirmed",
  COMPLETED = "completed",
  SETTLED = "settled",
  CANCELLED = "cancelled",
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
