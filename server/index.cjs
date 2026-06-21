const express = require("express");
const line = require("@line/bot-sdk");
const admin = require("firebase-admin");
const path = require("path");
const crypto = require("crypto");

// =====================================================
// 宜蘭之星 2.0 - 旗艦後端引擎 (淨化版)
// 定位：資訊服務業 - 媒合平台
// 合規說明：本系統僅收取居間媒合服務費 (總房價10%)
// =====================================================

// 0. 初始化 Firebase Admin
const serviceAccount = require(
  path.join(__dirname, "../serviceAccountKey.json"),
);
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}
const db = admin.firestore();
const claimService = require("./claimService.cjs");

// 1. 載入靈魂密鑰
const config = {
  channelSecret: "c3962302edfc086a906667f1d8d27c43",
  channelAccessToken:
    process.env.LINE_CHANNEL_ACCESS_TOKEN ||
    "請在此貼上LINE Channel Access Token",
};

const app = express();
app.use(express.json());
const client = new line.Client(config);

// WRITE GUARD: soft enforcement layer to monitor write origins
const WRITE_GUARD = {
  enabled: true,
  mode: "soft",
};
function guardWrite(origin) {
  if (!WRITE_GUARD.enabled) return true;
  if (origin === "server/index.cjs") return true;
  console.warn("[WRITE GUARD]", "write executed from:", origin);
  return true;
}

// --- API endpoints for secure booking status updates and report confirmations ---
// Require Firebase ID token in Authorization: Bearer <idToken>

app.post("/api/bookings/:id/status", async (req, res) => {
  guardWrite("server/index.cjs");
  try {
    const authHeader = req.headers.authorization || "";
    const match = authHeader.match(/Bearer (.*)/);
    if (!match) return res.status(401).json({ error: "missing token" });
    const idToken = match[1];
    const decoded = await admin.auth().verifyIdToken(idToken);
    const uid = decoded.uid;

    const bookingId = req.params.id;
    const { status, meta = {} } = req.body || {};
    if (!bookingId || !status)
      return res.status(400).json({ error: "missing params" });

    const bookingRef = db.collection("bookings").doc(bookingId);
    const bookingSnap = await bookingRef.get();
    if (!bookingSnap.exists)
      return res.status(404).json({ error: "booking not found" });
    const booking = bookingSnap.data();

    // Verify user is allowed: admin users or owner of the vendor
    const userDoc = await db.collection("users").doc(uid).get();
    const profile = userDoc.exists ? userDoc.data() : null;
    const isAdmin =
      profile &&
      (profile.role === "admin" ||
        profile.role === "admin_super_boss" ||
        profile.isAdmin);

    const vendorId = booking.vendorId || booking.ownerId || null;

    let allowed = false;
    if (isAdmin) allowed = true;
    if (vendorId && profile && Array.isArray(profile.claimedBAndBIds)) {
      // claimedBAndBIds stored as array of ",id,"
      const matchId = `,${String(vendorId)},`;
      allowed = profile.claimedBAndBIds.includes(matchId) || allowed;
    }

    if (!allowed) return res.status(403).json({ error: "not authorized" });

    // perform update
    const updatePayload = { status, ...meta };
    if (status === "cancelled") {
      // ensure cancelledAt
      updatePayload.cancelledAt = meta.cancelledAt || new Date().toISOString();
      updatePayload.cancelledBy = meta.cancelledBy || "vendor";
    }

    await bookingRef.update(updatePayload);

    if (status === "cancelled") {
      await db.collection("cancellations").add({
        bookingId,
        cancelledBy: updatePayload.cancelledBy,
        note: meta.note || null,
        createdAt: new Date().toISOString(),
        cancelledAt: updatePayload.cancelledAt,
      });
    }

    return res.json({ ok: true });
  } catch (e) {
    console.error("api /bookings/:id/status error", e);
    return res.status(500).json({ error: e.message });
  }
});

app.post("/api/reports/:period/:vendorId/confirm", async (req, res) => {
  guardWrite("server/index.cjs");
  try {
    const authHeader = req.headers.authorization || "";
    const match = authHeader.match(/Bearer (.*)/);
    if (!match) return res.status(401).json({ error: "missing token" });
    const idToken = match[1];
    const decoded = await admin.auth().verifyIdToken(idToken);
    const uid = decoded.uid;

    const { period, vendorId } = req.params;
    if (!period || !vendorId)
      return res.status(400).json({ error: "missing params" });

    const userDoc = await db.collection("users").doc(uid).get();
    const profile = userDoc.exists ? userDoc.data() : null;
    const isAdmin =
      profile &&
      (profile.role === "admin" ||
        profile.role === "admin_super_boss" ||
        profile.isAdmin);

    const matchId = `,${String(vendorId)},`;
    const allowed =
      isAdmin ||
      (profile &&
        Array.isArray(profile.claimedBAndBIds) &&
        profile.claimedBAndBIds.includes(matchId));
    if (!allowed) return res.status(403).json({ error: "not authorized" });

    const docRef = db
      .collection("monthly_reports")
      .doc(`${period}_${vendorId}`);
    const snap = await docRef.get();
    if (!snap.exists)
      return res.status(404).json({ error: "report not found" });

    await docRef.update({
      status: "vendor_confirmed",
      confirmedBy: uid,
      confirmedAt: new Date().toISOString(),
    });

    // Optionally notify platform finance here (LEFT FOR FUTURE)

    return res.json({ ok: true });
  } catch (e) {
    console.error("api /reports confirm error", e);
    return res.status(500).json({ error: e.message });
  }
});

// =====================================================
// 核心工具函數：逗號鐵律
// 格式：,ID, 確保資料庫精準對帳與分潤追蹤
// =====================================================
function formatId(rawId) {
  if (!rawId) return ",SYSTEM,";
  const cleaned = rawId.toString().replace(/,/g, "").trim();
  return `,${cleaned},`;
}

// Generate a human-friendly order number: ORD-YYYYMMDD-XXXXX (5 random alnum)
function generateOrderNumber() {
  const pad = (n) => String(n).padStart(2, "0");
  const d = new Date();
  const y = d.getFullYear();
  const m = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  // 5 chars random (hex-derived)
  const rand = crypto.randomBytes(3).toString("hex").slice(0, 5).toUpperCase();
  return `ORD-${y}${m}${day}-${rand}`;
}

// =====================================================
// 核心工具函數：計算媒合服務費 (10%)
// 規避代收全額風險 - 僅收取居間服務費
// =====================================================
function calcServiceFee(totalPrice) {
  return Math.floor(Number(totalPrice) * 0.1);
}

// --- Claim token endpoints ---

// POST /api/claim/generate
// Require an admin user's Firebase ID token in Authorization header.
app.post("/api/claim/generate", async (req, res) => {
  try {
    const authHeader = req.headers.authorization || "";
    const match = authHeader.match(/Bearer (.*)/);
    if (!match) return res.status(401).json({ error: "missing token" });
    const idToken = match[1];
    const decoded = await admin.auth().verifyIdToken(idToken);
    const uid = decoded.uid;

    // minimal admin check
    const userDoc = await db.collection("users").doc(uid).get();
    const profile = userDoc.exists ? userDoc.data() : null;
    const isAdmin =
      profile &&
      (profile.role === "admin" ||
        profile.role === "admin_super_boss" ||
        profile.isAdmin);
    if (!isAdmin) return res.status(403).json({ error: "not authorized" });

    const { bnbId, lineUserId } = req.body || {};
    if (!bnbId) return res.status(400).json({ error: "missing bnbId" });

    const token = await claimService.generateTokenForBnb(
      bnbId,
      lineUserId,
      uid,
    );
    const claimUrl = `${req.protocol}://${req.get("host")}/claim?token=${token}`;
    return res.json({ ok: true, token, claimUrl });
  } catch (e) {
    console.error("/api/claim/generate error", e);
    return res.status(500).json({ error: e.message });
  }
});

// GET /api/claim/token/:token - public
app.get("/api/claim/token/:token", async (req, res) => {
  try {
    const token = req.params.token;
    if (!token) return res.status(400).json({ error: "missing token" });

    const info = await claimService.getTokenInfo(token);
    if (!info) return res.status(404).json({ error: "token not found" });

    // fetch bnb summary
    const bnbSnap = await db.collection("bandbs").doc(String(info.bnbId)).get();
    const bnb = bnbSnap.exists ? bnbSnap.data() : null;

    return res.json({
      ok: true,
      token: info,
      bnbSummary: bnb
        ? {
            id: bnbSnap.id,
            name: bnb.name || bnb.title || null,
            city: bnb.city || null,
          }
        : null,
    });
  } catch (e) {
    console.error("/api/claim/token error", e);
    return res.status(500).json({ error: e.message });
  }
});

// POST /api/claim/confirm - front-end calls this with Firebase ID token (Authorization header)
app.post("/api/claim/confirm", async (req, res) => {
  guardWrite("server/index.cjs");
  try {
    const authHeader = req.headers.authorization || "";
    const match = authHeader.match(/Bearer (.*)/);
    if (!match) return res.status(401).json({ error: "missing token" });
    const idToken = match[1];
    const decoded = await admin.auth().verifyIdToken(idToken);
    const uid = decoded.uid;

    // try to get email from token, otherwise fetch user record
    let email = decoded.email;
    if (!email) {
      const userRec = await admin.auth().getUser(uid);
      email = userRec.email || null;
    }

    const { token } = req.body || {};
    if (!token) return res.status(400).json({ error: "missing token" });

    const result = await claimService.confirmToken(token, uid, email);

    // Optionally notify admin / line user here (left for later)

    return res.json({ ok: true, result });
  } catch (e) {
    console.error("/api/claim/confirm error", e);
    return res.status(500).json({ error: e.message });
  }
});

// POST /api/claim/adminBind
// Admin endpoint to bind a bnb to a Google account after phone confirmation.
// Body: { bnbId, ownerEmail, ownerPhone?, note? }
// Require admin Firebase ID token in Authorization header.
app.post("/api/claim/adminBind", async (req, res) => {
  guardWrite("server/index.cjs");
  try {
    const authHeader = req.headers.authorization || "";
    const match = authHeader.match(/Bearer (.*)/);
    if (!match) return res.status(401).json({ error: "missing token" });
    const idToken = match[1];
    const decoded = await admin.auth().verifyIdToken(idToken);
    const adminUid = decoded.uid;

    // minimal admin check
    const userDoc = await db.collection("users").doc(adminUid).get();
    const profile = userDoc.exists ? userDoc.data() : null;
    const isAdmin =
      profile &&
      (profile.role === "admin" ||
        profile.role === "admin_super_boss" ||
        profile.isAdmin);
    if (!isAdmin) return res.status(403).json({ error: "not authorized" });

    const { bnbId, ownerEmail, ownerPhone, note } = req.body || {};
    if (!bnbId || !ownerEmail)
      return res.status(400).json({ error: "missing bnbId or ownerEmail" });

    // find user by email to get uid (optional: if no user found, still allow setting ownerEmail without ownerUid)
    let ownerUid = null;
    try {
      const userRec = await admin.auth().getUserByEmail(ownerEmail);
      ownerUid = userRec.uid;
    } catch (ee) {
      // user not found: proceed without ownerUid (vendor must sign in later to claim full ownership)
      ownerUid = null;
    }

    const bnbRef = db.collection("bandbs").doc(String(bnbId));
    const bnbSnap = await bnbRef.get();
    if (!bnbSnap.exists)
      return res.status(404).json({ error: "bnb not found" });

    const ownerEmailFormatted = `,${String(ownerEmail).replace(/,/g, "")},`;

    // update bandb and write claims audit
    await db.runTransaction(async (tx) => {
      tx.update(bnbRef, {
        ownerEmail: ownerEmailFormatted,
        ownerUid: ownerUid,
        ownerPhone: ownerPhone || null,
        isClaimed: true,
        claimStatus: "provisional",
        claimedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      const claimsRef = db.collection("claims").doc();
      tx.set(claimsRef, {
        method: "admin_phone_verification",
        bnbId: String(bnbId),
        usedByAdminUid: adminUid,
        ownerEmail: ownerEmail,
        ownerUid: ownerUid || null,
        ownerPhone: ownerPhone || null,
        note: note || null,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    return res.json({ ok: true });
  } catch (e) {
    console.error("/api/claim/adminBind error", e);
    return res.status(500).json({ error: e.message });
  }
});

// GET /api/claim/findByPhone?phone=...  - public
// Returns matching bnb summary if phone matches ownerPhone
app.get("/api/claim/findByPhone", async (req, res) => {
  try {
    const rawPhone = (req.query.phone || "").toString().trim();
    if (!rawPhone) return res.status(400).json({ error: "missing phone" });

    // normalize phone: keep digits only, remove leading + and country code if common
    const normalize = (p) => p.toString().replace(/[^0-9]/g, "");
    const normalized = normalize(rawPhone);

    // For small scale, fetch bandbs where ownerPhone exists and match normalized
    const snaps = await db
      .collection("bandbs")
      .where("ownerPhone", "!=", null)
      .get();
    let found = null;
    snaps.forEach((docSnap) => {
      if (found) return;
      const data = docSnap.data() || {};
      const op = data.ownerPhone || "";
      const nop = normalize(op);
      // compare last 8 digits as tolerant match (handles country code differences)
      const lastDigits = (s, n = 8) => (s.length <= n ? s : s.slice(-n));
      if (lastDigits(nop) === lastDigits(normalized)) {
        found = {
          id: docSnap.id,
          name: data.name || data.title || null,
          city: data.city || null,
          ownerPhone: op,
        };
      }
    });

    if (!found) return res.status(404).json({ ok: false, error: "not found" });
    return res.json({ ok: true, bnb: found });
  } catch (e) {
    console.error("/api/claim/findByPhone error", e);
    return res.status(500).json({ error: e.message });
  }
});

// POST /api/claim/confirmPhone - user must be signed-in with Google (send Firebase idToken in Authorization)
// Body: { bnbId, phone }
app.post("/api/claim/confirmPhone", async (req, res) => {
  guardWrite("server/index.cjs");
  try {
    const authHeader = req.headers.authorization || "";
    const match = authHeader.match(/Bearer (.*)/);
    if (!match) return res.status(401).json({ error: "missing token" });
    const idToken = match[1];
    const decoded = await admin.auth().verifyIdToken(idToken);
    const uid = decoded.uid;
    const email = decoded.email || null;

    const { bnbId, phone } = req.body || {};
    if (!bnbId || !phone)
      return res.status(400).json({ error: "missing params" });

    const normalize = (p) => p.toString().replace(/[^0-9]/g, "");
    const normalized = normalize(phone);

    const bnbRef = db.collection("bandbs").doc(String(bnbId));
    const bnbSnap = await bnbRef.get();
    if (!bnbSnap.exists)
      return res.status(404).json({ error: "bnb not found" });
    const bnb = bnbSnap.data() || {};
    const ownerPhone = bnb.ownerPhone || "";
    const nop = normalize(ownerPhone);
    const lastDigits = (s, n = 8) => (s.length <= n ? s : s.slice(-n));

    if (lastDigits(nop) !== lastDigits(normalized)) {
      return res.status(403).json({ error: "phone mismatch" });
    }

    // bind: set ownerEmail and ownerUid so that this Google account owns the bnb
    const ownerEmailFormatted = email
      ? `,${String(email).replace(/,/g, "")},`
      : null;

    await db.runTransaction(async (tx) => {
      const updates = {
        isClaimed: true,
        claimStatus: "confirmed",
        claimedAt: admin.firestore.FieldValue.serverTimestamp(),
      };
      if (email) {
        updates.ownerEmail = ownerEmailFormatted;
        updates.ownerUid = uid;
      }
      tx.update(bnbRef, updates);

      const claimsRef = db.collection("claims").doc();
      tx.set(claimsRef, {
        method: "phone_and_google",
        bnbId: String(bnbId),
        usedByUid: uid,
        usedByEmail: email || null,
        ownerPhone: ownerPhone || null,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        note: "Phone verified then Google sign-in confirm",
      });
    });

    return res.json({ ok: true });
  } catch (e) {
    console.error("/api/claim/confirmPhone error", e);
    return res.status(500).json({ error: e.message });
  }
});

// POST /api/bookings/:id/submitPayment
// Traveler (authenticated) submits payment info. Persist paymentStatus = 'paid_pending', write payments record, notify vendor via LINE and platform LINE.
app.post("/api/bookings/:id/submitPayment", async (req, res) => {
  guardWrite("server/index.cjs");
  try {
    const authHeader = req.headers.authorization || "";
    const match = authHeader.match(/Bearer (.*)/);
    if (!match) return res.status(401).json({ error: "missing token" });
    const idToken = match[1];
    const decoded = await admin.auth().verifyIdToken(idToken);
    const uid = decoded.uid;
    const email = decoded.email || null;

    const bookingId = req.params.id;
    const { payerName, payerPhone, amount, accountLast5, receiptUrl } =
      req.body || {};
    if (!bookingId || !payerName || !payerPhone || !amount || !accountLast5)
      return res.status(400).json({ error: "missing params" });

    const bookingRef = db.collection("bookings").doc(bookingId);
    const bookingSnap = await bookingRef.get();
    if (!bookingSnap.exists)
      return res.status(404).json({ error: "booking not found" });
    const booking = bookingSnap.data();

    // Authorization: allow booking owner (userUid) or admin
    const userDoc = await db.collection("users").doc(uid).get();
    const profile = userDoc.exists ? userDoc.data() : null;
    const isAdmin =
      profile &&
      (profile.role === "admin" ||
        profile.role === "admin_super_boss" ||
        profile.isAdmin);
    if (!(isAdmin || (booking.userUid && booking.userUid === uid)))
      return res.status(403).json({ error: "not authorized" });

    // Idempotent: if already paid_pending or paid_confirmed, return ok (do not resend notifications)
    if (
      booking.paymentStatus === "paid_pending" ||
      booking.paymentStatus === "paid_confirmed"
    ) {
      return res.json({
        ok: true,
        message: "payment already submitted",
        bookingId,
      });
    }

    // Persist payment record and update booking atomically
    const paymentId = db
      .collection("bookings")
      .doc(bookingId)
      .collection("payments")
      .doc().id;
    const paymentRef = db
      .collection("bookings")
      .doc(bookingId)
      .collection("payments")
      .doc(paymentId);

    await db.runTransaction(async (tx) => {
      tx.set(paymentRef, {
        payerName,
        payerPhone,
        amount: Number(amount),
        accountLast5: String(accountLast5),
        receiptUrl: receiptUrl || null,
        submittedByUid: uid,
        submittedByEmail: email || null,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      tx.update(bookingRef, {
        paymentStatus: "paid_pending",
        paymentSubmittedAt: admin.firestore.FieldValue.serverTimestamp(),
        lastPaymentId: paymentId,
      });

      // write a simple notification/audit record
      const noteRef = db.collection("notifications").doc();
      tx.set(noteRef, {
        type: "payment_submitted",
        bookingId: String(bookingId),
        paymentId,
        payerName,
        payerPhone,
        amount: Number(amount),
        accountLast5: String(accountLast5),
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    // Notify vendor(s) via LINE
    try {
      const vendorId = booking.vendorId || booking.ownerId || null;
      const msgText = `旅客已上傳匯款資料\n民宿: ${booking.bnbName || booking.bnbTitle || booking.vendorName || vendorId}\n入住: ${booking.checkIn} → ${booking.checkOut}\n匯款人: ${payerName}\n金額: ${amount}\n帳號末5碼: ${accountLast5}\n請在 LINE 中按「確認」或「拒絕」。`;

      // find line_users linked to this vendor
      let lineUsers = [];
      if (vendorId) {
        const matchId = formatId(vendorId);
        const q1 = await db
          .collection("line_users")
          .where("referrerId", "==", matchId)
          .get();
        q1.forEach((d) => lineUsers.push(d.id));
        const q2 = await db
          .collection("line_users")
          .where("inviterId", "==", matchId)
          .get();
        q2.forEach((d) => {
          if (!lineUsers.includes(d.id)) lineUsers.push(d.id);
        });
      }

      // also notify platform official LINE if env set
      const platformLineUser = process.env.PLATFORM_LINE_USER_ID || null;

      const buttons = [
        {
          type: "postback",
          label: "已收到匯款",
          data: JSON.stringify({ action: "vendor_confirm", bookingId }),
        },
        {
          type: "postback",
          label: "查無匯款通知",
          data: JSON.stringify({ action: "vendor_no_payment", bookingId }),
        },
      ];
      if (process.env.PLATFORM_LINE_URI) {
        buttons.push({
          type: "uri",
          label: "聯絡平台",
          uri: process.env.PLATFORM_LINE_URI,
        });
      }

      const message = {
        type: "template",
        altText: "旅客已上傳匯款資料，請確認",
        template: {
          type: "buttons",
          text: msgText.substring(0, 1600),
          actions: buttons,
        },
      };

      const pushTargets = [...lineUsers];
      if (platformLineUser) pushTargets.push(platformLineUser);

      for (const uidTarget of pushTargets) {
        try {
          await client.pushMessage(uidTarget, message);
        } catch (err) {
          console.warn("LINE push failed for", uidTarget, err && err.message);
          // record failure to notifications
          await db.collection("notifications").add({
            type: "line_push_failed",
            target: uidTarget,
            bookingId: String(bookingId),
            error: err && err.message,
            createdAt: new Date().toISOString(),
          });
        }
      }
    } catch (e) {
      console.error("notify vendor error", e);
    }

    return res.json({ ok: true, bookingId, paymentStatus: "paid_pending" });
  } catch (e) {
    console.error("/api/bookings/:id/submitPayment error", e);
    return res.status(500).json({ error: e.message });
  }
});

// 2. 建立接收 LINE 訊息的 Webhook 接收站
// Additional write-centralizing endpoints

// POST /api/bandbs/:id  -> upsert bandb (merge)
app.post("/api/bandbs/:id", async (req, res) => {
  guardWrite("server/index.cjs");
  try {
    const authHeader = req.headers.authorization || "";
    const match = authHeader.match(/Bearer (.*)/);
    if (!match) return res.status(401).json({ error: "missing token" });
    const idToken = match[1];
    const decoded = await admin.auth().verifyIdToken(idToken);
    const uid = decoded.uid;

    const docId = req.params.id;
    const payload = req.body || {};
    if (!docId) return res.status(400).json({ error: "missing id" });

    const userDoc = await db.collection("users").doc(uid).get();
    const profile = userDoc.exists ? userDoc.data() : null;
    const isAdmin =
      profile &&
      (profile.role === "admin" ||
        profile.role === "admin_super_boss" ||
        profile.isAdmin);
    const matchId = `,${String(docId)},`;
    const allowed =
      isAdmin ||
      (profile &&
        Array.isArray(profile.claimedBAndBIds) &&
        profile.claimedBAndBIds.includes(matchId));
    if (!allowed) return res.status(403).json({ error: "not authorized" });

    const bnbRef = db.collection("bandbs").doc(String(docId));
    await bnbRef.set(
      { ...payload, updatedAt: admin.firestore.FieldValue.serverTimestamp() },
      { merge: true },
    );
    return res.json({ ok: true });
  } catch (e) {
    console.error("/api/bandbs/:id error", e);
    return res.status(500).json({ error: e.message });
  }
});

// POST /api/bandbs/:id/media -> attach media url
app.post("/api/bandbs/:id/media", async (req, res) => {
  guardWrite("server/index.cjs");
  try {
    const authHeader = req.headers.authorization || "";
    const match = authHeader.match(/Bearer (.*)/);
    if (!match) return res.status(401).json({ error: "missing token" });
    const idToken = match[1];
    const decoded = await admin.auth().verifyIdToken(idToken);
    const uid = decoded.uid;

    const docId = req.params.id;
    const { type, url } = req.body || {};
    if (!docId || !type || !url)
      return res.status(400).json({ error: "missing params" });

    const userDoc = await db.collection("users").doc(uid).get();
    const profile = userDoc.exists ? userDoc.data() : null;
    const isAdmin =
      profile &&
      (profile.role === "admin" ||
        profile.role === "admin_super_boss" ||
        profile.isAdmin);
    const matchId = `,${String(docId)},`;
    const allowed =
      isAdmin ||
      (profile &&
        Array.isArray(profile.claimedBAndBIds) &&
        profile.claimedBAndBIds.includes(matchId));
    if (!allowed) return res.status(403).json({ error: "not authorized" });

    const bnbRef = db.collection("bandbs").doc(String(docId));
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(bnbRef);
      if (!snap.exists) throw new Error("bnb not found");
      const data = snap.data() || {};
      if (type === "image") {
        const photos = Array.isArray(data.photos) ? data.photos : [];
        photos.push(url);
        tx.update(bnbRef, {
          photos,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      } else {
        const videos = Array.isArray(data.videos) ? data.videos : [];
        videos.push(url);
        tx.update(bnbRef, {
          videos,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
    });

    return res.json({ ok: true });
  } catch (e) {
    console.error("/api/bandbs/:id/media error", e);
    return res.status(500).json({ error: e.message });
  }
});

// POST /api/bandbs/:id/claim -> claim bnb
app.post("/api/bandbs/:id/claim", async (req, res) => {
  guardWrite("server/index.cjs");
  try {
    const authHeader = req.headers.authorization || "";
    const match = authHeader.match(/Bearer (.*)/);
    if (!match) return res.status(401).json({ error: "missing token" });
    const idToken = match[1];
    const decoded = await admin.auth().verifyIdToken(idToken);
    const uid = decoded.uid;

    const docId = req.params.id;
    const { ownerEmail } = req.body || {};
    if (!docId || !ownerEmail)
      return res.status(400).json({ error: "missing params" });

    const userDoc = await db.collection("users").doc(uid).get();
    const profile = userDoc.exists ? userDoc.data() : null;
    const isAdmin =
      profile &&
      (profile.role === "admin" ||
        profile.role === "admin_super_boss" ||
        profile.isAdmin);
    if (!isAdmin) return res.status(403).json({ error: "not authorized" });

    const bnbRef = db.collection("bandbs").doc(String(docId));
    await db.runTransaction(async (tx) => {
      tx.update(bnbRef, {
        ownerEmail: `,${String(ownerEmail).replace(/,/g, "")},`,
        isClaimed: true,
        claimStatus: "provisional",
        claimedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      const claimsRef = db.collection("claims").doc();
      tx.set(claimsRef, {
        method: "admin_api_claim",
        bnbId: String(docId),
        usedByAdminUid: uid,
        ownerEmail: ownerEmail,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    return res.json({ ok: true });
  } catch (e) {
    console.error("/api/bandbs/:id/claim error", e);
    return res.status(500).json({ error: e.message });
  }
});

// POST /api/leads -> capture lead (requires INTERNAL_API_KEY in Authorization header)
const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY || "";
app.post("/api/leads", async (req, res) => {
  guardWrite("server/index.cjs");
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader || authHeader !== `Bearer ${INTERNAL_API_KEY}`) {
      // Do not perform Firestore write if token missing or invalid
      return res.status(403).json({ success: false, error: "unauthorized" });
    }

    const payload = req.body || {};
    await db
      .collection("leads")
      .add({ ...payload, createdAt: new Date().toISOString() });
    return res.json({ ok: true });
  } catch (e) {
    console.error("/api/leads error", e);
    return res.status(500).json({ error: e.message });
  }
});

// POST /api/bookings -> create booking (atomic with lock)
app.post("/api/bookings", async (req, res) => {
  guardWrite("server/index.cjs");
  try {
    const booking = req.body || {};
    if (!booking.roomId || !booking.checkIn || !booking.checkOut)
      return res.status(400).json({ error: "missing params" });

    const bookingCollection = db.collection("bookings");
    const lockKey = `${booking.roomId}_${booking.checkIn}_${booking.checkOut}`;
    const lockDocRef = db.collection("booking_locks").doc(lockKey);

    const bookingId = await db.runTransaction(async (tx) => {
      const lockSnap = await tx.get(lockDocRef);
      if (lockSnap.exists) {
        const lockData = lockSnap.data();
        if (
          lockData &&
          lockData.lockedUntil &&
          new Date(lockData.lockedUntil).getTime() > Date.now()
        ) {
          throw new Error("ROOM_LOCKED");
        }
      }

      const roomRef = db.collection("rooms").doc(String(booking.roomId));
      const roomSnap = await tx.get(roomRef);
      if (roomSnap.exists) {
        const roomData = roomSnap.data();
        const blocked = Array.isArray(roomData.blockedDates)
          ? roomData.blockedDates
          : [];
        if (blocked.length > 0) {
          const newCheckIn = new Date(booking.checkIn);
          const newCheckOut = new Date(booking.checkOut);
          let cur = new Date(newCheckIn.getTime());
          while (cur.getTime() < newCheckOut.getTime()) {
            const y = cur.getUTCFullYear();
            const m = String(cur.getUTCMonth() + 1).padStart(2, "0");
            const d = String(cur.getUTCDate()).padStart(2, "0");
            const dayStr = `${y}-${m}-${d}`;
            if (blocked.includes(dayStr))
              throw new Error("ROOM_BLOCKED_BY_ICAL");
            cur.setUTCDate(cur.getUTCDate() + 1);
          }
        }
      }

      const q = bookingCollection
        .where("roomId", "==", booking.roomId)
        .where("status", "==", "pending");
      const snap = await tx.get(q);
      const newCheckIn = new Date(booking.checkIn).getTime();
      const newCheckOut = new Date(booking.checkOut).getTime();
      for (const d of snap.docs) {
        const data = d.data();
        const existingCheckIn = data.checkIn
          ? new Date(data.checkIn).getTime()
          : null;
        const existingCheckOut = data.checkOut
          ? new Date(data.checkOut).getTime()
          : null;
        if (existingCheckIn && existingCheckOut) {
          if (newCheckIn < existingCheckOut && existingCheckIn < newCheckOut)
            throw new Error("ROOM_LOCKED");
        }
      }

      const newBookingRef = bookingCollection.doc();
      const payload = {
        ...booking,
        lockKey,
        status: "pending",
        lockedUntil: new Date(Date.now() + 30 * 60000).toISOString(),
        createdAt: new Date().toISOString(),
      };
      tx.set(newBookingRef, payload);
      tx.set(lockDocRef, {
        bookingId: newBookingRef.id,
        lockKey,
        lockedUntil: payload.lockedUntil,
      });
      return newBookingRef.id;
    });

    return res.json({ ok: true, bookingId });
  } catch (e) {
    console.error("/api/bookings create error", e);
    return res.status(500).json({ error: e.message });
  }
});

// POST /api/booking_locks/:key/release -> release lock
app.post("/api/booking_locks/:key/release", async (req, res) => {
  guardWrite("server/index.cjs");
  try {
    const key = req.params.key;
    if (!key) return res.status(400).json({ error: "missing key" });
    const lockRef = db.collection("booking_locks").doc(String(key));
    await db.runTransaction(async (tx) => {
      const lockSnap = await tx.get(lockRef);
      if (!lockSnap.exists) return;
      tx.delete(lockRef);
    });
    return res.json({ ok: true });
  } catch (e) {
    console.error("/api/booking_locks release error", e);
    return res.status(500).json({ error: e.message });
  }
});

app.post("/webhook", line.middleware(config), (req, res) => {
  guardWrite("server/index.cjs");
  Promise.all(req.body.events.map(handleEvent))
    .then((result) => res.json(result))
    .catch((err) => {
      console.error("[錯誤] Webhook 處理失敗:", err);
      res.status(500).end();
    });
});

// 3. 核心大腦：處理 LINE 訊息
async function handleEvent(event) {
  guardWrite("server/index.cjs");
  // Handle postback actions first (vendor confirm/reject flows)
  if (event.type === "postback" && event.postback && event.postback.data) {
    try {
      const data = JSON.parse(event.postback.data);
      const action = data.action;
      const bookingId = data.bookingId;
      const userId =
        event.source && event.source.userId ? event.source.userId : null;

      if (!action || !bookingId) {
        return client.replyMessage(event.replyToken, {
          type: "text",
          text: "參數不足，無法處理。",
        });
      }

      // Fetch booking
      const bookingRef = db.collection("bookings").doc(String(bookingId));
      const bookingSnap = await bookingRef.get();
      if (!bookingSnap.exists) {
        return client.replyMessage(event.replyToken, {
          type: "text",
          text: "找不到該訂單，請聯絡平台。",
        });
      }
      const booking = bookingSnap.data();

      // Two-step confirmation: first postback asks for confirmation; second contains confirm: true
      if (action === "vendor_confirm") {
        if (!data.confirm) {
          // ask for final confirmation
          const confirmMsg = {
            type: "template",
            altText: "請再次確認：您是否已收到旅客匯款？",
            template: {
              type: "buttons",
              text: `請再次確認：您是否已收到旅客的匯款？\n訂單編號: ${booking.orderNumber || bookingId}`,
              actions: [
                {
                  type: "postback",
                  label: "我已收到匯款 (確定)",
                  data: JSON.stringify({
                    action: "vendor_confirm",
                    bookingId,
                    confirm: true,
                  }),
                },
                {
                  type: "postback",
                  label: "取消",
                  data: JSON.stringify({
                    action: "vendor_confirm_cancel",
                    bookingId,
                  }),
                },
              ],
            },
          };
          return client.replyMessage(event.replyToken, confirmMsg);
        }

        // final confirmation: mark booking as paid_confirmed and confirmed
        try {
          await db.runTransaction(async (tx) => {
            const bSnap = await tx.get(bookingRef);
            if (!bSnap.exists) throw new Error("booking not found in tx");
            const b = bSnap.data();
            if (b.paymentStatus === "paid_confirmed") {
              // idempotent: already confirmed
              return;
            }

            tx.update(bookingRef, {
              paymentStatus: "paid_confirmed",
              vendorConfirmed: true,
              vendorConfirmedAt: admin.firestore.FieldValue.serverTimestamp(),
              vendorConfirmedByLineUser: userId || null,
              status: "confirmed",
              confirmedAt: admin.firestore.FieldValue.serverTimestamp(),
            });

            // add blocked dates to room doc (if roomId present)
            if (b.roomId) {
              const roomRef = db.collection("rooms").doc(String(b.roomId));
              const roomSnap = await tx.get(roomRef);
              const existing = roomSnap.exists
                ? roomSnap.data().blockedDates || []
                : [];
              // compute dates between checkIn (inclusive) and checkOut (exclusive)
              const newDates = [];
              const ci = new Date(b.checkIn);
              const co = new Date(b.checkOut);
              let cur = new Date(ci.getTime());
              while (cur.getTime() < co.getTime()) {
                const y = cur.getUTCFullYear();
                const m = String(cur.getUTCMonth() + 1).padStart(2, "0");
                const d = String(cur.getUTCDate()).padStart(2, "0");
                const dayStr = `${y}-${m}-${d}`;
                if (!existing.includes(dayStr)) newDates.push(dayStr);
                cur.setUTCDate(cur.getUTCDate() + 1);
              }
              const merged = Array.from(new Set([...existing, ...newDates]));
              tx.update(roomRef, { blockedDates: merged });
            }

            // remove booking lock if exists
            if (b.lockKey) {
              const lockRef = db
                .collection("booking_locks")
                .doc(String(b.lockKey));
              tx.delete(lockRef);
            }

            // write notification
            const noteRef = db.collection("notifications").doc();
            tx.set(noteRef, {
              type: "vendor_confirmed",
              bookingId: String(bookingId),
              vendorLineUser: userId || null,
              createdAt: admin.firestore.FieldValue.serverTimestamp(),
            });
          });

          // notify vendor and platform
          const replyText = `感謝確認！已標記本訂單為【已收到匯款】及【確認接單】。訂單編號: ${booking.orderNumber || bookingId}`;
          await client.replyMessage(event.replyToken, {
            type: "text",
            text: replyText,
          });

          // notify platform admin if configured
          if (process.env.PLATFORM_LINE_USER_ID) {
            try {
              await client.pushMessage(process.env.PLATFORM_LINE_USER_ID, {
                type: "text",
                text: `業者已確認收款：訂單 ${booking.orderNumber || bookingId}`,
              });
            } catch (e) {
              console.warn("notify platform admin failed", e && e.message);
            }
          }
        } catch (e) {
          console.error("vendor confirm tx error", e);
          return client.replyMessage(event.replyToken, {
            type: "text",
            text: "處理確認時發生錯誤，請稍後再試或聯絡平台。",
          });
        }

        return null;
      }

      if (action === "vendor_no_payment") {
        // vendor reports that they cannot find payment. Ask for confirmation first.
        if (!data.confirm) {
          const confirmMsg = {
            type: "template",
            altText: "請再次確認：您是否查無旅客匯款？",
            template: {
              type: "buttons",
              text: `請再次確認：您是否查無旅客的匯款通知？\n訂單編號: ${booking.orderNumber || bookingId}`,
              actions: [
                {
                  type: "postback",
                  label: "查無匯款，已通知平台處理",
                  data: JSON.stringify({
                    action: "vendor_no_payment",
                    bookingId,
                    confirm: true,
                  }),
                },
                {
                  type: "postback",
                  label: "取消",
                  data: JSON.stringify({
                    action: "vendor_no_payment_cancel",
                    bookingId,
                  }),
                },
              ],
            },
          };
          return client.replyMessage(event.replyToken, confirmMsg);
        }

        // final: vendor reports no payment found — do NOT cancel order automatically
        try {
          await db.runTransaction(async (tx) => {
            const bSnap = await tx.get(bookingRef);
            if (!bSnap.exists) throw new Error("booking not found in tx");
            const b = bSnap.data();

            tx.update(bookingRef, {
              paymentStatus: "no_payment_reported",
              vendorReportedNoPayment: true,
              vendorReportedAt: admin.firestore.FieldValue.serverTimestamp(),
            });

            // write notification for staff to follow up
            const noteRef = db.collection("notifications").doc();
            tx.set(noteRef, {
              type: "vendor_reported_no_payment",
              bookingId: String(bookingId),
              vendorLineUser: userId || null,
              createdAt: admin.firestore.FieldValue.serverTimestamp(),
            });
          });

          await client.replyMessage(event.replyToken, {
            type: "text",
            text: `已記錄：您回報查無匯款。平台客服將會協助查核，訂單 ${booking.orderNumber || bookingId} 保留中。`,
          });

          // notify platform admin
          if (process.env.PLATFORM_LINE_USER_ID) {
            try {
              await client.pushMessage(process.env.PLATFORM_LINE_USER_ID, {
                type: "text",
                text: `業者回報查無匯款：訂單 ${booking.orderNumber || bookingId}，請客服處理`,
              });
            } catch (e) {
              console.warn("notify platform admin failed", e && e.message);
            }
          }
        } catch (e) {
          console.error("vendor no payment tx error", e);
          return client.replyMessage(event.replyToken, {
            type: "text",
            text: "處理回報時發生錯誤，請稍後再試或聯絡平台。",
          });
        }

        return null;
      }

      // unknown action fallback
      return client.replyMessage(event.replyToken, {
        type: "text",
        text: "不支援的操作。",
      });
    } catch (err) {
      console.error("postback handling error", err);
      try {
        return client.replyMessage(event.replyToken, {
          type: "text",
          text: "處理中發生錯誤",
        });
      } catch (e) {
        console.error(e);
      }
      return null;
    }
  }

  if (event.type !== "message" || event.message.type !== "text") {
    return Promise.resolve(null);
  }

  const userId = event.source.userId;
  const messageText = event.message.text.trim();

  // 逗號鐵律：所有 ID 前後加逗號
  let trackedMemberId = formatId("SYSTEM");

  // 【推薦追蹤邏輯】：抓取業者推廣連結帶入的ID (格式: ID=email)
  if (messageText.startsWith("ID=")) {
    const rawId = messageText.split("=")[1];
    if (rawId) {
      // 逗號鐵律強制執行
      trackedMemberId = formatId(rawId);

      // 將推薦關係持久化至 Firestore
      await db
        .collection("line_users")
        .doc(userId)
        .set(
          {
            lineUserId: userId,
            referrerId: trackedMemberId, // 格式: ,ID,
            inviterId: formatId(rawId), // 格式: ,ID,（雙重確保）
            lastInteraction: admin.firestore.FieldValue.serverTimestamp(),
            platform: "LINE",
            note: "宜蘭之星媒合平台掃碼追蹤",
          },
          { merge: true },
        );

      console.log(`[掃碼追蹤] 新客戶進場！推薦者 ID: ${trackedMemberId}`);

      return client.replyMessage(event.replyToken, {
        type: "text",
        text: `✅ 歡迎來到 YilanStay 宜蘭之星！\n您已成功鎖定業者推薦優惠（追蹤碼: ${trackedMemberId}）。\n\n接下來可直接詢問民宿房況，或點選下方按鈕立即支付10%預約金確認訂單。`,
      });
    }
  }

  // 從 Firestore 抓取該用戶先前綁定的推薦ID
  const userDoc = await db.collection("line_users").doc(userId).get();
  if (userDoc.exists && userDoc.data().referrerId) {
    trackedMemberId = userDoc.data().referrerId;
  }

  // =====================================================
  // 產出 Flex Message：
  // 核心：支付金額鎖定為 10% (平台媒合服務費)
  // 90% 在現場支付，確保不被認定為代收全額旅費
  // =====================================================
  const flexMessage = {
    type: "flex",
    altText: "【宜蘭之星】預約服務 - 立即支付10%媒合服務費",
    contents: {
      type: "bubble",
      size: "mega",
      hero: {
        type: "image",
        url: "https://yilanstay.台灣/images/main.jpg",
        size: "full",
        aspectRatio: "20:13",
        aspectMode: "cover",
      },
      header: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#020617",
        paddingAll: "16px",
        contents: [
          {
            type: "text",
            text: "宜蘭之星 YilanStay",
            weight: "bold",
            size: "xl",
            color: "#39FF14",
          },
          {
            type: "text",
            text: "合法民宿媒合資訊服務平台",
            size: "xs",
            color: "#888888",
            margin: "sm",
          },
        ],
      },
      body: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#0f172a",
        paddingAll: "16px",
        spacing: "md",
        contents: [
          {
            type: "box",
            layout: "horizontal",
            contents: [
              {
                type: "text",
                text: "服務類型",
                size: "xs",
                color: "#888888",
                flex: 2,
              },
              {
                type: "text",
                text: "居間媒合資訊服務",
                size: "xs",
                color: "#ffffff",
                flex: 3,
                align: "end",
              },
            ],
          },
          {
            type: "box",
            layout: "horizontal",
            contents: [
              {
                type: "text",
                text: "媒合服務費",
                size: "xs",
                color: "#888888",
                flex: 2,
              },
              {
                type: "text",
                text: "總房價 × 10%",
                size: "xs",
                color: "#39FF14",
                flex: 3,
                align: "end",
                weight: "bold",
              },
            ],
          },
          {
            type: "box",
            layout: "horizontal",
            contents: [
              {
                type: "text",
                text: "尾款方式",
                size: "xs",
                color: "#888888",
                flex: 2,
              },
              {
                type: "text",
                text: "現場支付 (90%)",
                size: "xs",
                color: "#aaaaaa",
                flex: 3,
                align: "end",
              },
            ],
          },
          {
            type: "separator",
            margin: "md",
          },
          {
            type: "text",
            text: `追蹤碼：${trackedMemberId}`,
            size: "xxs",
            color: "#444444",
            margin: "md",
          },
        ],
      },
      footer: {
        type: "box",
        layout: "vertical",
        backgroundColor: "#020617",
        spacing: "sm",
        paddingAll: "16px",
        contents: [
          {
            type: "button",
            style: "primary",
            color: "#39FF14",
            height: "sm",
            action: {
              type: "uri",
              label: "💳 立即支付10%媒合服務費",
              // 傳至支付頁，金額為 10%，並帶入追蹤 ID
              uri: `https://yilanstay.台灣/pay?deposit=10&ref=${encodeURIComponent(trackedMemberId)}`,
            },
          },
          {
            type: "button",
            style: "secondary",
            height: "sm",
            action: {
              type: "uri",
              label: "🏠 瀏覽所有合法民宿",
              uri: "https://yilanstay.台灣",
            },
          },
        ],
        flex: 0,
      },
      styles: {
        header: { backgroundColor: "#020617" },
        body: { backgroundColor: "#0f172a" },
        footer: { backgroundColor: "#020617" },
      },
    },
  };

  return client.replyMessage(event.replyToken, flexMessage);
}

// require escalation worker (starts automatically)
try {
  require("./escalationWorker.cjs");
} catch (e) {
  console.warn("escalationWorker load failed", e && e.message);
}

// 4. 啟動伺服器
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`[系統啟動] 宜蘭之星 2.0 旗艦引擎上線，監聽通訊埠: ${port}`);
  console.log(
    `[合規聲明] 本系統定位為資訊服務業，僅收取居間媒合服務費 (10%)。`,
  );
  console.log(`[逗號鐵律] 會員ID格式: ,ID, 已強制啟動。`);
});
