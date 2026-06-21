import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  doc,
  getDoc,
  onSnapshot,
} from "firebase/firestore";
import { db } from "../firebase";
import { BAndB, Lead } from "../types";

const BNB_COLLECTION = "bandbs";
const LEAD_COLLECTION = "leads";
const SERVER_API_BASE =
  (typeof window !== "undefined" && (window as any).SERVER_API_BASE) || "";

export const getBnbs = async (isLegalOnly: boolean = false) => {
  const bnbRef = collection(db, BNB_COLLECTION);
  let q = query(bnbRef, orderBy("priority", "desc"));

  if (isLegalOnly) {
    q = query(
      bnbRef,
      where("isLegal", "==", true),
      orderBy("priority", "desc"),
    );
  }

  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as BAndB);
};

export const getBnbById = async (id: string) => {
  const docRef = doc(db, BNB_COLLECTION, id);
  const snapshot = await getDoc(docRef);
  if (snapshot.exists()) {
    return { id: snapshot.id, ...snapshot.data() } as BAndB;
  }
  return null;
};

export const captureLead = async (lead: Omit<Lead, "id" | "createdAt">) => {
  const res = await fetch(`${SERVER_API_BASE}/api/leads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(lead),
  });
  return await res.json();
};

export const claimBnb = async (bnbId: string, ownerEmail: string) => {
  const res = await fetch(
    `${SERVER_API_BASE}/api/bandbs/${encodeURIComponent(bnbId)}/claim`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ownerEmail }),
    },
  );
  return await res.json();
};

export const updateBnb = async (id: string, data: Partial<BAndB>) => {
  const res = await fetch(
    `${SERVER_API_BASE}/api/bandbs/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    },
  );
  return await res.json();
};

export const addBnb = async (bnb: Omit<BAndB, "id">) => {
  const res = await fetch(`${SERVER_API_BASE}/api/bandbs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(bnb),
  });
  return await res.json();
};

export const getMessages = (
  bnbId: string,
  callback: (messages: any[]) => void,
) => {
  const q = query(
    collection(db, "messages"),
    where("bAndBId", "==", bnbId),
    orderBy("timestamp", "asc"),
  );
  return onSnapshot(q, (snapshot) => {
    callback(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
  });
};

export const sendMessage = async (messageData: any) => {
  const res = await fetch(`${SERVER_API_BASE}/api/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(messageData),
  });
  return await res.json();
};

export const getPlatformSettings = (callback: (settings: any) => void) => {
  const docRef = doc(db, "settings", "platform");
  return onSnapshot(docRef, (snapshot) => {
    if (snapshot.exists()) {
      callback(snapshot.data());
    }
  });
};

export const updatePlatformSettings = async (settings: any) => {
  const res = await fetch(`${SERVER_API_BASE}/api/settings/platform`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(settings),
  });
  return await res.json();
};

// ----------------------------
// iCal / blockedDates sync
// ----------------------------

function formatDateYYYYMMDD(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseICalDates(icalText: string) {
  // Very small iCal parser: extract DTSTART and DTEND from VEVENTs
  const lines = icalText.split(/\r?\n/).map((l) => l.trim());
  const dates: string[] = [];
  let inEvent = false;
  let dtstart: string | null = null;
  let dtend: string | null = null;

  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      inEvent = true;
      dtstart = null;
      dtend = null;
      continue;
    }
    if (line === "END:VEVENT") {
      if (dtstart) {
        // parse dtstart and dtend
        const parseVal = (val: string) => {
          // strip parameters
          const parts = val.split(":");
          return parts.slice(1).join(":");
        };
        const s = parseVal(dtstart);
        const e = dtend ? parseVal(dtend) : null;
        // convert to Date
        const toDate = (v: string) => {
          // YYYYMMDD or YYYYMMDDTHHMMSSZ or with timezone
          if (/^\d{8}$/.test(v)) {
            const y = Number(v.slice(0, 4));
            const m = Number(v.slice(4, 6)) - 1;
            const d = Number(v.slice(6, 8));
            return new Date(Date.UTC(y, m, d));
          }
          // try ISO-like
          const iso = v.replace(/Z$/, "");
          const formatted =
            iso.slice(0, 4) +
            "-" +
            iso.slice(4, 6) +
            "-" +
            iso.slice(6, 8) +
            (iso.length > 8 ? "T" + iso.slice(9) : "");
          const dt = new Date(formatted);
          return isNaN(dt.getTime()) ? new Date(v) : dt;
        };
        const startDate = toDate(s);
        const endDate = e ? toDate(e) : null;
        if (endDate && endDate.getTime() > startDate.getTime()) {
          // add each date from start (inclusive) to end (exclusive)
          let cur = new Date(startDate.getTime());
          while (cur.getTime() < endDate.getTime()) {
            dates.push(formatDateYYYYMMDD(cur));
            cur.setUTCDate(cur.getUTCDate() + 1);
          }
        } else {
          dates.push(formatDateYYYYMMDD(startDate));
        }
      }
      inEvent = false;
      dtstart = null;
      dtend = null;
      continue;
    }

    if (inEvent) {
      if (line.startsWith("DTSTART")) dtstart = line;
      if (line.startsWith("DTEND")) dtend = line;
    }
  }

  // unique
  return Array.from(new Set(dates));
}

export async function syncBlockedDates(roomId: string, icalUrl: string) {
  try {
    const res = await fetch(
      `${SERVER_API_BASE}/api/rooms/${encodeURIComponent(roomId)}/sync_blocked_dates`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ icalUrl }),
      },
    );
    if (!res.ok) throw new Error("sync failed");
    const json = await res.json();
    return json.blockedDates || [];
  } catch (err) {
    throw err;
  }
}

// ----------------------------
// Reporting functions
// ----------------------------

function parseDate(value: any): Date | null {
  if (!value) return null;
  if (typeof value === "string") {
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === "object" && value !== null && "seconds" in value) {
    return new Date(value.seconds * 1000);
  }
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

function monthRange(year: number, month: number) {
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 1, 0, 0, 0));
  return { start, end };
}

export async function getOwnerMonthlyReport(
  ownerId: string,
  year: number,
  month: number,
) {
  const { start, end } = monthRange(year, month);
  const bookingsRef = collection(db, "bookings");
  const q = query(bookingsRef, where("status", "==", "completed"));
  const snap = await getDocs(q);
  const orders: any[] = [];
  let ownerMonthlyRevenue = 0;
  let ownerOrderCount = 0;
  let ownerPlatformFee = 0;

  snap.forEach((docSnap) => {
    const data: any = docSnap.data();
    const completedAt =
      parseDate(data.completedAt) || parseDate(data.createdAt);
    if (!completedAt) return;
    if (completedAt < start || completedAt >= end) return;

    if (data.vendorId !== ownerId && data.ownerId !== ownerId) return;

    const depositAmount = Number(data.deposit || 0);
    const totalAmount = Number(data.total || data.totalAmount || 0);
    const finalAmount = Number(
      data.finalAmount || totalAmount - depositAmount || totalAmount,
    );
    const platformFee = Math.round((totalAmount || 0) * 0.1);

    orders.push({
      bookingId: docSnap.id,
      guestName: data.userName || data.userEmail || "",
      checkIn: data.checkIn || data.checkInDate || null,
      checkOut: data.checkOut || data.checkOutDate || null,
      depositAmount,
      finalAmount,
      totalAmount,
      status: data.status,
      completedAt: data.completedAt || null,
    });

    ownerMonthlyRevenue += finalAmount || 0;
    ownerOrderCount += 1;
    ownerPlatformFee += platformFee;
  });

  return {
    orders,
    stats: {
      ownerMonthlyRevenue,
      ownerOrderCount,
      ownerPlatformFee,
    },
  };
}

export async function getAdminMonthlyReport(
  year: number,
  month: number,
  filters: { ownerId?: string; roomId?: string } = {},
) {
  const { start, end } = monthRange(year, month);
  const bookingsRef = collection(db, "bookings");
  const q = query(bookingsRef, where("status", "==", "completed"));
  const snap = await getDocs(q);

  const orders: any[] = [];
  let totalOrders = 0;
  let totalRevenue = 0;
  let totalPlatformFee = 0;
  let totalOwnerRevenue = 0;

  snap.forEach((docSnap) => {
    const data: any = docSnap.data();
    const completedAt =
      parseDate(data.completedAt) || parseDate(data.createdAt);
    if (!completedAt) return;
    if (completedAt < start || completedAt >= end) return;

    if (
      filters.ownerId &&
      data.vendorId !== filters.ownerId &&
      data.ownerId !== filters.ownerId
    )
      return;
    if (filters.roomId && data.roomId !== filters.roomId) return;

    const totalAmount = Number(data.total || data.totalAmount || 0);
    const platformFee = Math.round((totalAmount || 0) * 0.1);
    const ownerRevenue = (totalAmount || 0) - platformFee;

    orders.push({
      bookingId: docSnap.id,
      vendorId: data.vendorId || data.ownerId || null,
      roomId: data.roomId || null,
      guestName: data.userName || data.userEmail || "",
      checkIn: data.checkIn || data.checkInDate || null,
      checkOut: data.checkOut || data.checkOutDate || null,
      totalAmount,
      status: data.status,
      completedAt: data.completedAt || null,
    });

    totalOrders += 1;
    totalRevenue += totalAmount;
    totalPlatformFee += platformFee;
    totalOwnerRevenue += ownerRevenue;
  });

  return {
    orders,
    stats: {
      totalOrders,
      totalRevenue,
      totalPlatformFee,
      totalOwnerRevenue,
    },
  };
}

export async function getGlobalRevenue(year: number, month: number) {
  const { start, end } = monthRange(year, month);
  const bookingsRef = collection(db, "bookings");
  const q = query(bookingsRef, where("status", "==", "completed"));
  const snap = await getDocs(q);

  let totalRevenue = 0;
  let totalOrders = 0;

  snap.forEach((docSnap) => {
    const data: any = docSnap.data();
    const completedAt =
      parseDate(data.completedAt) || parseDate(data.createdAt);
    if (!completedAt) return;
    if (completedAt < start || completedAt >= end) return;

    const totalAmount = Number(data.total || data.totalAmount || 0);
    totalRevenue += totalAmount;
    totalOrders += 1;
  });

  const platformRevenue = Math.round(totalRevenue * 0.1);
  const ownerRevenue = totalRevenue - platformRevenue;
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  return {
    stats: {
      totalRevenue,
      platformRevenue,
      ownerRevenue,
      totalOrders,
      averageOrderValue,
    },
  };
}
