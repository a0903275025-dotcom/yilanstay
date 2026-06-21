const admin = require("firebase-admin");
const crypto = require("crypto");
const fetch = require("node-fetch");

function generateTokenString() {
  // 16 chars hex token
  return crypto.randomBytes(8).toString("hex");
}

async function generateTokenForBnb(bnbId, lineUserId, createdByUid = null) {
  if (!bnbId) throw new Error("missing bnbId");
  const resp = await fetch(
    `${process.env.INTERNAL_API_URL || "http://localhost:3000"}/api/claim/generate`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bnbId, lineUserId, createdByUid }),
    },
  );
  if (!resp.ok) throw new Error("internal api error");
  const json = await resp.json();
  return json.token;
}

async function getTokenInfo(token) {
  if (!token) return null;
  // keep as read-only directly from Firestore for convenience
  const db = admin.firestore();
  const docRef = db.collection("claimTokens").doc(token);
  const snap = await docRef.get();
  if (!snap.exists) return null;
  const data = snap.data();
  return data;
}

async function confirmToken(token, uid, email) {
  if (!token) throw new Error("missing token");
  if (!uid) throw new Error("missing uid");
  if (!email) throw new Error("missing email");

  const resp = await fetch(
    `${process.env.INTERNAL_API_URL || "http://localhost:3000"}/api/claim/confirm`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, uid, email }),
    },
  );
  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error("internal api error: " + txt);
  }
  const json = await resp.json();
  return json;
}

module.exports = {
  generateTokenForBnb,
  getTokenInfo,
  confirmToken,
};
