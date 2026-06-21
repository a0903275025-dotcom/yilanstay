import { calcFinance } from "@/services/financeService";

type MonthlyReport = {
  totalRevenue: number;
  totalPlatformFee: number;
  totalOwnerNet: number;
  bookingCount: number;
};

async function postToGas(payload: any, url?: string) {
  if (!url) return null;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return res;
  } catch (e) {
    console.error("monthlyReportService: failed to POST to GAS", e);
    return null;
  }
}

export async function generateMonthlyReport(bookings: any[]): Promise<MonthlyReport> {
  const finances = (bookings || []).map((b) => calcFinance(b));

  const totalRevenue = finances.reduce((s, f) => s + (f.total || 0), 0);
  const totalPlatformFee = finances.reduce((s, f) => s + (f.platformFee || 0), 0);
  const totalOwnerNet = finances.reduce((s, f) => s + (f.ownerNet || 0), 0);
  const bookingCount = bookings ? bookings.length : 0;

  const report: MonthlyReport = {
    totalRevenue,
    totalPlatformFee,
    totalOwnerNet,
    bookingCount,
  };

  // Resolve GAS webapp URL from common possible env locations
  const gasUrl =
    (typeof process !== "undefined" && (process.env as any)?.GAS_WEBAPP_URL) ||
    (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_GAS_WEBAPP_URL) ||
    (typeof window !== "undefined" && (window as any).GAS_WEBAPP_URL) ||
    undefined;

  if (gasUrl) {
    // fire-and-forget, but await to let caller know it's attempted
    try {
      await postToGas({ type: "monthly_report", data: report }, gasUrl);
    } catch (e) {
      // already caught in postToGas
    }
  } else {
    // no URL configured; log for visibility
    console.warn("monthlyReportService: GAS_WEBAPP_URL not configured, skipping POST");
  }

  return report;
}

export default { generateMonthlyReport };
