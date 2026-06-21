import { 
  collection, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  addDoc, 
  updateDoc, 
  setDoc,
  doc, 
  getDoc,
  onSnapshot,
  Timestamp
} from 'firebase/firestore';
import { db } from '../firebase';
import { BAndB, Booking, BookingStatus, Lead } from '../types';

const BNB_COLLECTION = 'bandbs';
const BOOKING_COLLECTION = 'bookings';
const LEAD_COLLECTION = 'leads';

export const getBnbs = async (isLegalOnly: boolean = false) => {
  const bnbRef = collection(db, BNB_COLLECTION);
  let q = query(bnbRef, orderBy('priority', 'desc'));
  
  if (isLegalOnly) {
    q = query(bnbRef, where('isLegal', '==', true), orderBy('priority', 'desc'));
  }
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as BAndB));
};

export const getBnbById = async (id: string) => {
  const docRef = doc(db, BNB_COLLECTION, id);
  const snapshot = await getDoc(docRef);
  if (snapshot.exists()) {
    return { id: snapshot.id, ...snapshot.data() } as BAndB;
  }
  return null;
};

export const createBooking = async (booking: Omit<Booking, 'id'>) => {
  const bookingRef = collection(db, BOOKING_COLLECTION);
  return await addDoc(bookingRef, {
    ...booking,
    createdAt: Timestamp.now()
  });
};

export const captureLead = async (lead: Omit<Lead, 'id' | 'createdAt'>) => {
  const leadRef = collection(db, LEAD_COLLECTION);
  return await addDoc(leadRef, {
    ...lead,
    createdAt: Timestamp.now().toDate().toISOString()
  });
};

export const claimBnb = async (bnbId: string, ownerEmail: string) => {
  const docRef = doc(db, BNB_COLLECTION, bnbId);
  // In a real app, we'd verify the email matches the ownerEmail field (with commas)
  return await updateDoc(docRef, {
    isClaimed: true,
    claimedBy: ownerEmail
  });
};

export const updateBnb = async (id: string, data: Partial<BAndB>) => {
  const docRef = doc(db, BNB_COLLECTION, id);
  return await updateDoc(docRef, data);
};

export const addBnb = async (bnb: Omit<BAndB, 'id'>) => {
  const bnbRef = collection(db, BNB_COLLECTION);
  return await addDoc(bnbRef, {
    ...bnb,
    createdAt: Timestamp.now().toDate().toISOString()
  });
};

export const getMessages = (bnbId: string, callback: (messages: any[]) => void) => {
  const q = query(
    collection(db, 'messages'),
    where('bAndBId', '==', bnbId),
    orderBy('timestamp', 'asc')
  );
  return onSnapshot(q, (snapshot) => {
    callback(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  });
};

export const sendMessage = async (messageData: any) => {
  return await addDoc(collection(db, 'messages'), {
    ...messageData,
    timestamp: Timestamp.now().toDate().toISOString()
  });
};

export const getPlatformSettings = (callback: (settings: any) => void) => {
  const docRef = doc(db, 'settings', 'platform');
  return onSnapshot(docRef, (snapshot) => {
    if (snapshot.exists()) {
      callback(snapshot.data());
    }
  });
};

export const updatePlatformSettings = async (settings: any) => {
  const docRef = doc(db, 'settings', 'platform');
  return await setDoc(docRef, settings, { merge: true });
};
