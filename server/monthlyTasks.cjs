const admin = require("firebase-admin");
const cron = require("node-cron");
const fetch = require("node-fetch");

// monthlyTasks.cjs
// Tasks: 1) Daily 18:00 auto-complete check-in bookings for today (unless marked guest-cancelled)
//        2) If it's the last day of month at 18:00, generate monthly reports per vendor

const db = admin.firestore();
const INTERNAL_API_URL =
  process.env.INTERNAL_API_URL || "http://localhost:3000";

function isLastDayOfMonth(date = new Date()) {
  const today = new Date(date);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  return tomorrow.getMonth() !== today.getMonth();
}

function toYMD(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function monthRangeForDate(date = new Date()) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 1, 0, 0, 0));
  return { start, end };
}

async function autoCompleteTodaysCheckIns() {
  try {
    const todayStr = toYMD(new Date());
    // find bookings with checkIn matching today (either checkIn or checkInDate fields)
    const col = db.collection("bookings");
    const snaps = await col.get();
    const updates = [];

    snaps.forEach((docSnap) => {
      const b = docSnap.data();
      const id = docSnap.id;
      const checkIn = b.checkIn || b.checkInDate || null;
      if (!checkIn) return;
      const checkInDateStr = toYMD(checkIn);
      // skip if not today
      if (checkInDateStr !== todayStr) return;
      // skip if already completed or cancelled
      if (b.status === "completed" || b.status === "cancelled") return;
      // skip if vendor already marked as guest-cancelled (cancelledBy === 'guest')
      if (b.cancelledBy === "guest") return;
      // otherwise mark completed
      updates.push({
        id,
        data: { status: "completed", completedAt: new Date().toISOString() },
      });
    });

    for (const u of updates) {
      try {
        await fetch(
          `${INTERNAL_API_URL}/api/bookings/${encodeURIComponent(u.id)}/status`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status: u.data.status,
              meta: { automatedBy: "monthlyTasks" },
            }),
          },
        );
      } catch (err) {
        console.error("autoComplete POST failed for", u.id, err);
      }
    }

    console.log(
      `[monthlyTasks] autoCompleteTodaysCheckIns: triggered ${updates.length} bookings to complete`,
    );
  } catch (e) {
    console.error("[monthlyTasks] autoCompleteTodaysCheckIns failed", e);
  }
}

async function generateMonthlyReportsIfNeeded(now = new Date()) {
  try {
    if (!isLastDayOfMonth(now)) return;
    const { start, end } = monthRangeForDate(now);
    const period = `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, "0")}`;

    // load vendors
    const vendorsSnap = await db.collection("vendors").get();
    const vendors = vendorsSnap.docs.map((d) => d.data());

    for (const v of vendors) {
      const vendorId = String(v.id);
      const bookingsSnap = await db
        .collection("bookings")
        .where("status", "==", "completed")
        .where("vendorId", "==", vendorId)
        .get();

      const bookings = bookingsSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((b) => {
          const completedAt = b.completedAt ? new Date(b.completedAt) : null;
          return completedAt && completedAt >= start && completedAt < end;
        });

      let totalRevenue = 0;
      const bookingDetails = bookings.map((b) => {
        const total = Number(b.totalAmount || b.total || 0);
        const deposit = Number(b.depositAmount || Math.round(total * 0.2));
        const platformFeeRate =
          v.platformFeeRate != null ? v.platformFeeRate : 0.1;
        const pf = Math.round(total * platformFeeRate);
        totalRevenue += total;
        return {
          bookingId: b.id,
          orderDate: b.createdAt || null,
          depositAmount: deposit,
          depositPaidAt: b.depositPaidAt || null,
          finalAmount: total - deposit,
          finalPaidAt: b.finalPaidAt || b.completedAt || null,
          totalAmount: total,
          platformFee: pf,
        };
      });

      const totalPlatformFee = Math.round(
        totalRevenue * (v.platformFeeRate != null ? v.platformFeeRate : 0.1),
      );
      const totalOwnerReceivable = totalRevenue - totalPlatformFee;

      const reportDoc = {
        period,
        vendorId,
        generatedAt: new Date().toISOString(),
        status: "generated",
        totals: {
          totalRevenue,
          totalPlatformFee,
          totalOwnerReceivable,
          bookingCount: bookingDetails.length,
        },
        bookings: bookingDetails,
        note: "確認業者請於隔日1號匯款於平台帳號。如有任何問題請在 LINE 官方帳號 或 致電詢問平台負責人。",
      };

      try {
        await fetch(`${INTERNAL_API_URL}/api/tasks/monthlyReport`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ period, vendorId, report: reportDoc }),
        });
      } catch (err) {
        console.error("monthlyReport POST failed for vendor", vendorId, err);
      }
    }

    console.log(
      `[monthlyTasks] generateMonthlyReportsIfNeeded: triggered report generation for period ${period}`,
    );
  } catch (e) {
    console.error("[monthlyTasks] generateMonthlyReportsIfNeeded failed", e);
  }
}

// schedule daily at 18:00 server time
cron.schedule("0 18 * * *", async () => {
  const now = new Date();
  console.log(`[monthlyTasks] running daily tasks at ${now.toISOString()}`);
  await autoCompleteTodaysCheckIns();
  await generateMonthlyReportsIfNeeded(now);
});

console.log("[monthlyTasks] cron scheduled: daily at 18:00");
