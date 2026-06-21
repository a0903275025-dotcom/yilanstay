const admin = require("firebase-admin");
const line = require("@line/bot-sdk");

// Escalation worker: unlock expired locks, send reminders for paid_pending bookings
// Runs in process via setInterval. Configure via environment variables.

const db = admin.firestore();
// fallback fetch helper
const _fetch =
  typeof fetch !== "undefined"
    ? fetch
    : (url, opts) => {
        try {
          return require("node-fetch")(url, opts);
        } catch (e) {
          console.warn("fetch not available", e);
          return Promise.resolve(null);
        }
      };
const CHANNEL_ACCESS_TOKEN = process.env.LINE_CHANNEL_ACCESS_TOKEN || null;
const PLATFORM_LINE_USER_ID = process.env.PLATFORM_LINE_USER_ID || null;
const CHECK_INTERVAL_SECONDS =
  Number(process.env.ESCALATION_CHECK_INTERVAL_SECONDS) || 60; // default every 60s
const REMINDER_INTERVAL_MS =
  (Number(process.env.ESCALATION_REMINDER_MINUTES) || 5) * 60 * 1000; // default 5 minutes

let client = null;
if (CHANNEL_ACCESS_TOKEN)
  client = new line.Client({ channelAccessToken: CHANNEL_ACCESS_TOKEN });

async function pushMessageToLine(targetUserId, message) {
  if (!client) return { ok: false, error: "no_line_client" };
  try {
    await client.pushMessage(targetUserId, message);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

async function notifyVendorByBooking(booking, text, templateActions) {
  try {
    const vendorId = booking.vendorId || booking.ownerId || null;
    if (!vendorId) {
      // fallback notify platform admin
      if (PLATFORM_LINE_USER_ID) {
        await pushMessageToLine(PLATFORM_LINE_USER_ID, { type: "text", text });
      }
      return;
    }

    // find linked line_users
    const matchId = `,${String(vendorId)},`;
    const users = [];
    const q1 = await db
      .collection("line_users")
      .where("referrerId", "==", matchId)
      .get();
    q1.forEach((d) => users.push(d.id));
    const q2 = await db
      .collection("line_users")
      .where("inviterId", "==", matchId)
      .get();
    q2.forEach((d) => {
      if (!users.includes(d.id)) users.push(d.id);
    });

    const pushTargets = users.slice();
    if (PLATFORM_LINE_USER_ID) pushTargets.push(PLATFORM_LINE_USER_ID);

    const message = templateActions
      ? {
          type: "template",
          altText: text.substring(0, 1600),
          template: {
            type: "buttons",
            text: text.substring(0, 1600),
            actions: templateActions,
          },
        }
      : { type: "text", text };

    for (const uid of pushTargets) {
      const res = await pushMessageToLine(uid, message);
      // do not write to Firestore from worker; instead, notify server via internal API for logging
      try {
        await _fetch(
          `${process.env.INTERNAL_API_URL || "http://localhost:3000"}/internal/notifications`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: res.ok ? "line_push_success" : "line_push_failed",
              target: uid,
              bookingId: booking.id || null,
              error: res.ok ? null : res.error,
              createdAt: new Date().toISOString(),
            }),
          },
        );
      } catch (e) {
        console.warn("notify worker -> internal notifications failed", e);
      }
    }
  } catch (e) {
    console.warn("notifyVendorByBooking error", e);
  }
}

async function processExpiredPendings() {
  const nowIso = new Date().toISOString();
  const now = Date.now();
  try {
    // Expire plain pending bookings (not paid)
    const q = db
      .collection("bookings")
      .where("status", "==", "pending")
      .where("lockedUntil", "<=", new Date().toISOString());
    const snap = await q.get();
    for (const doc of snap.docs) {
      const b = doc.data();
      const bookingRef = doc.ref;
      // Worker must not write to Firestore. Request server to expire booking via internal API
      try {
        await _fetch(
          `${process.env.INTERNAL_API_URL || "http://localhost:3000"}/internal/bookings/${doc.id}/expire`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              reason: "expired_by_worker",
              now: new Date().toISOString(),
            }),
          },
        );
      } catch (e) {
        console.error("worker -> expire API failed", e);
      }
    }
  } catch (e) {
    console.error("processExpiredPendings error", e);
  }
}

async function processPaidPendingExpirations() {
  try {
    // Find paid_pending bookings whose lockedUntil passed and not yet unlocked
    const now = new Date().toISOString();
    const q = db
      .collection("bookings")
      .where("paymentStatus", "==", "paid_pending")
      .where("lockedUntil", "<=", now);
    const snap = await q.get();
    for (const doc of snap.docs) {
      const b = doc.data();
      const bookingRef = doc.ref;

      // Worker must not write to Firestore. Request server to handle paid_pending expiration via internal API
      try {
        await _fetch(
          `${process.env.INTERNAL_API_URL || "http://localhost:3000"}/internal/bookings/${doc.id}/paid_pending_expire`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ now: new Date().toISOString() }),
          },
        );
      } catch (e) {
        console.error("worker -> paid_pending_expire API failed", e);
      }

      // After transaction, send the first notification (outside tx)
      // We will assemble message and actions similar to other notifications
      const msgText = `注意：訂單 ${doc.id}（已付款）在保留期結束前未獲業者回覆，系統暫時解鎖房源。請立即回覆是否接單。`;
      const actions = [
        {
          type: "postback",
          label: "已收到匯款",
          data: JSON.stringify({ action: "vendor_confirm", bookingId: doc.id }),
        },
        {
          type: "postback",
          label: "查無匯款",
          data: JSON.stringify({
            action: "vendor_no_payment",
            bookingId: doc.id,
          }),
        },
      ];
      await notifyVendorByBooking({ ...b, id: doc.id }, msgText, actions);
    }
  } catch (e) {
    console.error("processPaidPendingExpirations error", e);
  }
}

async function processEscalationReminders() {
  try {
    const now = Date.now();
    // Find bookings with escalation.count == 1 and lastSentAt <= now - REMINDER_INTERVAL_MS
    const snap1 = await db
      .collection("bookings")
      .where("escalation.count", "==", 1)
      .get();
    for (const doc of snap1.docs) {
      const b = doc.data();
      const last =
        b.escalation && b.escalation.lastSentAt
          ? new Date(b.escalation.lastSentAt).getTime()
          : 0;
      if (now - last >= REMINDER_INTERVAL_MS) {
        // send second reminder and increment count
        // Request server to increment escalation via internal API (worker is read-only)
        try {
          await _fetch(
            `${process.env.INTERNAL_API_URL || "http://localhost:3000"}/internal/bookings/${doc.id}/escalation_step`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ step: 2, now: new Date().toISOString() }),
            },
          );
        } catch (e) {
          console.error("worker -> escalation_step API failed", e);
        }

        const msgText = `第二次提醒：訂單 ${doc.id}（已付款）尚未回覆。請盡快回覆，否則客服將電話聯絡。`;
        const actions = [
          {
            type: "postback",
            label: "已收到匯款",
            data: JSON.stringify({
              action: "vendor_confirm",
              bookingId: doc.id,
            }),
          },
          {
            type: "postback",
            label: "查無匯款",
            data: JSON.stringify({
              action: "vendor_no_payment",
              bookingId: doc.id,
            }),
          },
        ];
        await notifyVendorByBooking({ ...b, id: doc.id }, msgText, actions);
      }
    }

    // Find escalation.count == 2 and lastSentAt >= REMINDER_INTERVAL_MS (i.e. 2nd reminder was sent earlier) -> escalate to staff
    const snap2 = await db
      .collection("bookings")
      .where("escalation.count", "==", 2)
      .get();
    for (const doc of snap2.docs) {
      const b = doc.data();
      const last =
        b.escalation && b.escalation.lastSentAt
          ? new Date(b.escalation.lastSentAt).getTime()
          : 0;
      if (now - last >= REMINDER_INTERVAL_MS) {
        // Request server to mark needs_staff_call via internal API (worker is read-only)
        try {
          await _fetch(
            `${process.env.INTERNAL_API_URL || "http://localhost:3000"}/internal/bookings/${doc.id}/needs_staff_call`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ now: new Date().toISOString() }),
            },
          );
        } catch (e) {
          console.error("worker -> needs_staff_call API failed", e);
        }
        // notify platform admin
        if (PLATFORM_LINE_USER_ID) {
          await pushMessageToLine(PLATFORM_LINE_USER_ID, {
            type: "text",
            text: `需要人工處理：訂單 ${doc.id}（已付但業者未回覆）。`,
          });
        }
      }
    }
  } catch (e) {
    console.error("processEscalationReminders error", e);
  }
}

function startWorker() {
  console.log(
    "Escalation worker started. Interval:",
    CHECK_INTERVAL_SECONDS,
    "s",
  );
  setInterval(async () => {
    try {
      await processExpiredPendings();
      await processPaidPendingExpirations();
      await processEscalationReminders();
    } catch (e) {
      console.error("Escalation worker loop error", e);
    }
  }, CHECK_INTERVAL_SECONDS * 1000);
}

// Start automatically when required
startWorker();

module.exports = {
  startWorker,
};
