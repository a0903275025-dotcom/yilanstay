import {
  collection,
  doc,
  query,
  where,
  getDocs,
  getDoc,
} from "firebase/firestore";
import { db } from "../firebase";
// NOTE: Write operations removed; use server API endpoints for writes
const SERVER_API_BASE =
  (typeof window !== "undefined" && (window as any).SERVER_API_BASE) || "";

export type BookingPayload = { [key: string]: any };

/**
 * Create a booking document in 'bookings' collection with atomic lock and overlap check.
 */
export async function createBooking(booking: BookingPayload) {
  const bookingCollectionRef = collection(db, "bookings");

  const nowIso = new Date().toISOString();
  const lockedUntil = new Date(Date.now() + 30 * 60 * 1000).toISOString();

  if (booking && booking.roomId && booking.checkIn && booking.checkOut) {
    // Perform read-only availability checks, then call server API to create booking
    const lockKey = `${booking.roomId}_${booking.checkIn}_${booking.checkOut}`;

    // check blockedDates from rooms/{roomId}
    try {
      const roomDocRef = doc(db, "rooms", booking.roomId);
      const roomSnap = await getDoc(roomDocRef);
      if (roomSnap.exists()) {
        const roomData: any = roomSnap.data();
        const blocked: string[] = Array.isArray(roomData.blockedDates)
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
            if (blocked.includes(dayStr)) {
              throw new Error("ROOM_BLOCKED_BY_ICAL");
            }
            cur.setUTCDate(cur.getUTCDate() + 1);
          }
        }
      }
    } catch (e) {
      if (e instanceof Error) throw e;
    }

    // check existing pending bookings for overlap (read-only)
    const q = query(
      bookingCollectionRef,
      where("roomId", "==", booking.roomId),
      where("status", "==", "pending"),
    );
    const snap = await getDocs(q as any);
    const newCheckIn = new Date(booking.checkIn).getTime();
    const newCheckOut = new Date(booking.checkOut).getTime();
    for (const d of snap.docs) {
      const data: any = d.data();
      const existingCheckIn = data.checkIn
        ? new Date(data.checkIn).getTime()
        : null;
      const existingCheckOut = data.checkOut
        ? new Date(data.checkOut).getTime()
        : null;
      if (existingCheckIn && existingCheckOut) {
        if (newCheckIn < existingCheckOut && existingCheckIn < newCheckOut) {
          throw new Error("ROOM_LOCKED");
        }
      }
    }

    // call server API to create booking (server performs atomic writes)
    const resp = await fetch(`${SERVER_API_BASE}/api/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(booking),
    });

    const json = await resp.json();
    return json.bookingId;
  }

  // fallback: no roomId info, but still check blockedDates if possible
  if (booking && booking.roomId && booking.checkIn && booking.checkOut) {
    const roomDocRef = doc(db, "rooms", booking.roomId);
    try {
      const roomSnap = await getDoc(roomDocRef);
      if (roomSnap.exists()) {
        const roomData: any = roomSnap.data();
        const blocked: string[] = Array.isArray(roomData.blockedDates)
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
            if (blocked.includes(dayStr)) {
              throw new Error("ROOM_BLOCKED_BY_ICAL");
            }
            cur.setUTCDate(cur.getUTCDate() + 1);
          }
        }
      }
    } catch (e) {
      // ignore and proceed
    }
  }

  // fallback: call server API to create booking
  const resp = await fetch(`${SERVER_API_BASE}/api/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(booking),
  });
  const json = await resp.json();
  return json.bookingId;
}

// ===== Lock management helpers =====
// Set booking status and manage lock document accordingly.
export async function setBookingStatus(bookingId: string, status: string) {
  // Delegate status update to server API
  try {
    await fetch(`${SERVER_API_BASE}/api/bookings/${bookingId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
  } catch (e) {
    console.warn("setBookingStatus: server API call failed", e);
  }
}

// Release lock by lockKey (safe: deletes without condition)
export async function releaseLockByKey(lockKey: string) {
  if (!lockKey) return;

  // Delegate lock release to server API
  try {
    await fetch(
      `${SERVER_API_BASE}/api/booking_locks/${encodeURIComponent(lockKey)}/release`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      },
    );
  } catch (e) {
    console.warn("releaseLockByKey: server API call failed", e);
  }
}
