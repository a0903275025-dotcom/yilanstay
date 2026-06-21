# Code Citations

## License: unknown

https://github.com/AlexVazani/NMS/blob/10a8bd98cd23597667df73bf4fc22c52b3c00de8/client/src/components/common/DataGridCustomToolbar.jsx

````
---

## 1. c:\Users\USER\Desktop\YilanStay_BSeQ_正式上線版_總後台修復_20260526_083707\src\components\OperatorDashboard.tsx

**前 150 行原始內容：**

```typescript
// =======================
// User
// =======================
export type UserProfile = {
  uid: string;
  email: string;
  name?: string;
  role: "admin" | "operator" | "user";
  createdAt?: string;
};

// =======================
// Room
// =======================
export type RoomType = {
  type: string;
  weekdayPrice?: number;
  weekendPrice?: number;
  price?: number;
  maxPeople?: number;
  bedding?: string;
  description?: string;
  amenities?: string[];
  photos?: string[];
};

// =======================
// B&B / Listing
// =======================
export type BAndB = {
  id: string;

  name: string;
  description: string;
  detailedDescription?: string;

  address?: string;
  imageUrl?: string;
  photos?: string[];
  videos?: string[];

  weekdayPrice?: number;
  weekendPrice?: number;

  totalRooms?: number;
  maxPeople?: number;

  roomDetails?: RoomType[];

  ownerEmail?: string;
  ownerEmails?: string[];

  isLegal?: boolean;
  isClaimed?: boolean;
  verificationCode?: string;

  claimedAt?: string;
  updatedAt?: string;

  // amenities flags（你現在 OperatorDashboard 用的那些）
  wifi?: boolean;
  parking?: boolean;
  babyBath?: boolean;
  garden?: boolean;
  restaurant?: boolean;
  shuttleService?: boolean;

  // allow dynamic legacy fields (避免舊資料炸掉)
  [key: string]: any;
};

// =======================
// Booking
// =======================
export type Booking = {
  id: string;

  bAndBId: string;
  roomType: string;

  userName?: string;
  userEmail?: string;
  userPhone?: string;

  checkInDate: string;
  checkOutDate: string;

  totalAmount?: number;
  commissionAmount?: number;

  status: "pending" | "confirmed" | "checked_in" | "checked_out" | "cancelled";

  paymentMethod?: string;

  createdAt?: string;
};
````

- **包含 `export type Booking`**: ✅ 是
- **包含 `checked_in`**: ✅ 是
- **包含 `checked_out`**: ✅ 是

---

## 2. c:\Users\USER\Desktop\YilanStay*BSeQ*正式上線版\_總後台修復\_20260526_083707_backup_before_BSeQ_patch_20260525_234626\src\components\OperatorDashboard.tsx

**前 150 行原始內容：**

```typescript
import React, { useState, useEffect } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  ShieldCheck,
  Lock,
  Sparkles,
  ShieldAlert,
  Info,
  ArrowRight,
  Edit,
  Save,
  X,
  Plus,
  Trash2,
  Image as ImageIcon,
  Video,
  Home,
  Activity,
  ChevronRight
} from 'lucide-react';
import { motion } from 'framer-motion';
import { BAndB, UserProfile } from '../types';
import { db, storage } from '../firebase';
import { doc, updateDoc, addDoc, collection, query, onSnapshot } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import ChatWindow from './ChatWindow';
import { getAIChatResponse } from '../services/gemini';

// 美觀 Toast 通知系統
const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
  const el = document.createElement('div');
  el.style.cssText = `
    position:fixed; bottom:32px; right:32px; z-index:9999;
    padding:16px 24px; border-radius:16px; font-weight:900; font-size:14px;
    backdrop-filter:blur(12px); border:1px solid;
    animation: slideIn 0.3s ease;
    ${type === 'success'
      ? 'background:rgba(16,185,129,0.15); border-color:rgba(16,185,129,0.4); color:#34d399;'
      : 'background:rgba(239,68,68,0.15); border-color:rgba(239,68,68,0.4); color:#f87171;'
    }
  `;
  el.textContent = (type === 'success' ? '✅ ' : '❌ ') + msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
};
const toast = {
  success: (msg: string) => showToast(msg, 'success'),
  error: (msg: string) => showToast(msg, 'error'),
};

interface OperatorDashboardProps {
  user: FirebaseUser;
  profile: UserProfile;
  listings: BAndB[];
}

const OperatorDashboard = ({ user, profile, listings }: OperatorDashboardProps) => {
  const [activeTab, setActiveTab] = useState<'listings' | 'messages' | 'ai-sentinel' | 'bookings' | 'finance' | 'promo'>('listings');
  const [subTab, setSubTab] = useState<'basic' | 'facilities' | 'rooms' | 'media' | 'inventory'>('basic');
  const [activePromoTab, setActivePromoTab] = useState<'line' | 'poster'>('line');
  const [allBookings, setAllBookings] = useState<any[]>([]);
  const [selectedBnbId, setSelectedBnbId] = useState<string | null>(null);
  const [editingBnb, setEditingBnb] = useState<BAndB | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [claimCandidate, setClaimCandidate] = useState<BAndB | null>(null);
  const [verificationInput, setVerificationInput] = useState('');
  const [isClaiming, setIsClaiming] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [bankInfo, setBankInfo] = useState({ bankCode: '', branchCode: '', accountNo: '' });

  const myListings = (profile.role === 'admin' && listings.length > 0)
    ? listings
    : listings.filter(l => l.ownerEmail === `,${user.email},` || l.ownerEmail === user.email);

  useEffect(() => {
    const q = query(collection(db, 'bookings'));
    return onSnapshot(q, (s) => setAllBookings(s.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, []);

  const myBookings = allBookings.filter(b => myListings.some(l => l.id === b.bAndBId));

  const handleExportToLark = () => {
    const headers = ['民宿名稱', '房間類型', '旅客姓名', '聯絡電話', '入住日期', '退房日期', '總金額', '平台佣金', '訂單狀態', '支付方式'];
    const exportData = myBookings; // 使用業者自己的訂單
    const csvContent = [
      headers.join(','),
      ...exportData.map(b => {
        const bnb = listings.find(l => l.id === b.bAndBId);
        return [
          `"${bnb?.name || '未知'}"`,
          `"${b.roomType}"`,
          `"${b.userName || b.userEmail}"`,
          `"${b.userPhone || ''}"`,
          `"${b.checkInDate}"`,
          `"${b.checkOutDate}"`,
          b.totalAmount || 0,
          b.commissionAmount || 0,
          `"${b.status}"`,
          `"${b.paymentMethod || '線上支付'}"`
        ].join(',');
      })
    ].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MyBookings_${new Date().toISOString().slice(0,10)}.csv`;
    link.click();
    toast.success('導出成功！共 ' + exportData.length + ' 筆訂單');
  };

  const handleUpdateBookingStatus = async (id: string, status: string) => {
    try {
      await updateDoc(doc(db, 'bookings', id), { status });
      toast.success('訂單狀態已更新');
    } catch (e) {
      toast.error('更新失敗');
    }
  };

  // 初始化選中的民宿
  React.useEffect(() => {
    if (myListings.length > 0 && !selectedBnbId) {
      setSelectedBnbId(myListings[0].id);
      setEditingBnb(myListings[0]);
    }
  }, [myListings]);

  // 當選中民宿改變時，同步編輯狀態
  React.useEffect(() => {
    const selected = myListings.find(l => l.id === selectedBnbId);
    if (selected) {
      setEditingBnb(selected);
    }
  }, [selectedBnbId, myListings]);

  const isAllLegal = myListings.every(l => l.isLegal);

  const handleSave = async () => {
    if (!editingBnb) return;
    setIsSaving(true);
    try {
      const bnbRef = doc(db, 'bandbs', editingBnb.id);
      await updateDoc(bnbRef, {
        ...editingBnb,
        updatedAt: new Date().toISOString()
      });
      alert('更新成功！');
```

- **包含 `export type Booking`**: ❌ 否
- **包含 `checked_in`**: ❌ 否
- **包含 `checked_out`**: ❌ 否

---

## 3. c:\Users\USER\Desktop\YilanStay*BSeQ*正式上線版\_總後台修復\_20260526_083707\terraform\src\components\OperatorDashboard.tsx

**前 150 行原始內容：**

```typescript
import React, { useState, useEffect } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  ShieldCheck,
  Lock,
  Sparkles,
  ShieldAlert,
  Info,
  ArrowRight,
  Edit,
  Save,
  X,
  Plus,
  Trash2,
  Image as ImageIcon,
  Video,
  Home,
  Activity,
  ChevronRight
} from 'lucide-react';
import { motion } from 'framer-motion';
import { BAndB, UserProfile } from '../types';
import { db, storage } from '../firebase';
import { doc, updateDoc, addDoc, collection, query, onSnapshot } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import ChatWindow from './ChatWindow';
import { getAIChatResponse } from '../services/gemini';

// 美觀 Toast 通知系統
const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
  const el = document.createElement('div');
  el.style.cssText = `
    position:fixed; bottom:32px; right:32px; z-index:9999;
    padding:16px 24px; border-radius:16px; font-weight:900; font-size:14px;
    backdrop-filter:blur(12px); border:1px solid;
    animation: slideIn 0.3s ease;
    ${type === 'success'
      ? 'background:rgba(16,185,129,0.15); border-color:rgba(16,185,129,0.4); color:#34d399;'
      : 'background:rgba(239,68,68,0.15); border-color:rgba(239,68,68,0.4); color:#f87171;'
    }
  `;
  el.textContent = (type === 'success' ? '✅ ' : '❌ ') + msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
};
const toast = {
  success: (msg: string) => showToast(msg, 'success'),
  error: (msg: string) => showToast(msg, 'error'),
};

interface OperatorDashboardProps {
  user: FirebaseUser;
  profile: UserProfile;
  listings: BAndB[];
}

const OperatorDashboard = ({ user, profile, listings }: OperatorDashboardProps) => {
  const [activeTab, setActiveTab] = useState<'listings' | 'messages' | 'ai-sentinel' | 'bookings' | 'finance' | 'promo'>('listings');
  const [subTab, setSubTab] = useState<'basic' | 'facilities' | 'rooms' | 'media' | 'inventory'>('basic');
  const [activePromoTab, setActivePromoTab] = useState<'line' | 'poster'>('line');
  const [allBookings, setAllBookings] = useState<any[]>([]);
  const [selectedBnbId, setSelectedBnbId] = useState<string | null>(null);
  const [editingBnb, setEditingBnb] = useState<BAndB | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [claimCandidate, setClaimCandidate] = useState<BAndB | null>(null);
  const [verificationInput, setVerificationInput] = useState('');
  const [isClaiming, setIsClaiming] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [bankInfo, setBankInfo] = useState({ bankCode: '', branchCode: '', accountNo: '' });

  const myListings = (profile.role === 'admin' && listings.length > 0)
    ? listings
    : listings.filter(l => l.ownerEmail === `,${user.email},` || l.ownerEmail === user.email);

  useEffect(() => {
    const q = query(collection(db, 'bookings'));
    return onSnapshot(q, (s) => setAllBookings(s.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, []);

  const myBookings = allBookings.filter(b => myListings.some(l => l.id === b.bAndBId));

  const handleExportToLark = () => {
    const headers = ['民宿名稱', '房間類型', '旅客姓名', '聯絡電話', '入住日期', '退房日期', '總金額', '平台佣金', '訂單狀態', '支付方式'];
    const exportData = myBookings; // 使用業者自己的訂單
    const csvContent = [
      headers.join(','),
      ...exportData.map(b => {
        const bnb = listings.find(l => l.id === b.bAndBId);
        return [
          `"${bnb?.name || '未知'}"`,
          `"${b.roomType}"`,
          `"${b.userName || b.userEmail}"`,
          `"${b.userPhone || ''}"`,
          `"${b.checkInDate}"`,
          `"${b.checkOutDate}"`,
          b.totalAmount || 0,
          b.commissionAmount || 0,
          `"${b.status}"`,
          `"${b.paymentMethod || '線上支付'}"`
        ].join(',');
      })
    ].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MyBookings_${new Date().toISOString().slice(0,10)}.csv`;
    link.click();
    toast.success('導出成功！共 ' + exportData.length + ' 筆訂單');
  };

  const handleUpdateBookingStatus = async (id: string, status: string) => {
    try {
      await updateDoc(doc(db, 'bookings', id), { status });
      toast.success('訂單狀態已更新');
    } catch (e) {
      toast.error('更新失敗');
    }
  };

  // 初始化選中的民宿
  React.useEffect(() => {
    if (myListings.length > 0 && !selectedBnbId) {
      setSelectedBnbId(myListings[0].id);
      setEditingBnb(myListings[0]);
    }
  }, [myListings]);

  // 當選中民宿改變時，同步編輯狀態
  React.useEffect(() => {
    const selected = myListings.find(l => l.id === selectedBnbId);
    if (selected) {
      setEditingBnb(selected);
    }
  }, [selectedBnbId, myListings]);

  const isAllLegal = myListings.every(l => l.isLegal);

  const handleSave = async () => {
    if (!editingBnb) return;
    setIsSaving(true);
    try {
      const bnbRef = doc(db, 'bandbs', editingBnb.id);
      await updateDoc(bnbRef, {
        ...editingBnb,
        updatedAt: new Date().toISOString()
      });
      alert('更新成功！');
```

- **包含 `export type Booking`**: ❌ 否
- **包含 `checked_in`**: ❌ 否
- **包含 `checked_out`**: ❌ 否

---

## 4. c:\Users\USER\Desktop\YilanStay*BSeQ*正式上線版*總後台修復\_20260526_083707\YilanStay_BSeQ*正式上線版\_總後台修復\_20260526_083707_backup_before_BSeQ_patch_20260525_234626\src\components\OperatorDashboard.tsx

**前 150 行原始內容：** (與 #2 相同)

- **包含 `export type Booking`**: ❌ 否
- **包含 `checked_in`**: ❌ 否
- **包含 `checked_out`**: ❌ 否

---

## 5. c:\Users\USER\Desktop\YilanStay*BSeQ*正式上線版*總後台修復\_20260526_083707\YilanStay_BSeQ*正式上線版\_總後台修復\_20260526_083707\terraform\src\components\OperatorDashboard.tsx

**前 150 行原始內容：** (與 #3 相同)

- **包含 `export type Booking`**: ❌ 否
- **包含 `checked_in`**: ❌ 否
- **包含 `checked_out`**: ❌ 否

---

## 6. c:\Users\USER\Desktop\YilanStay*BSeQ*正式上線版*總後台修復\_20260526_083707\YilanStay_BSeQ*正式上線版\_總後台修復\_20260526_083707\src\components\OperatorDashboard.tsx

**前 150 行原始內容：**

```typescript
import { Bandb, UserProfile } from "../types";
import { User as FirebaseUser } from "firebase/auth";
import {
  ShieldCheck,
  Lock,
  Sparkles,
  ShieldAlert,
  Info,
  ArrowRight,
  Edit,
  Save,
  X,
  Plus,
  Trash2,
  Image as ImageIcon,
  Video,
  Home,
  Activity,
  ChevronRight,
} from "lucide-react";
import { motion } from "framer-motion";
import { Bandb, UserProfile } from "../types";
import { db, storage } from "../firebase";
import {
  doc,
  updateDoc,
  addDoc,
  collection,
  query,
  onSnapshot,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import ChatWindow from "./ChatWindow";
import { getAIChatResponse } from "../services/gemini";

// 美觀 Toast 通知系統
const showToast = (msg: string, type: "success" | "error" = "success") => {
  const el = document.createElement("div");
  el.style.cssText = `
    position:fixed; bottom:32px; right:32px; z-index:9999;
    padding:16px 24px; border-radius:16px; font-weight:900; font-size:14px;
    backdrop-filter:blur(12px); border:1px solid;
    animation: slideIn 0.3s ease;
    ${
      type === "success"
        ? "background:rgba(16,185,129,0.15); border-color:rgba(16,185,129,0.4); color:#34d399;"
        : "background:rgba(239,68,68,0.15); border-color:rgba(239,68,68,0.4); color:#f87171;"
    }
  `;
  el.textContent = (type === "success" ? "✅ " : "❌ ") + msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
};
const toast = {
  success: (msg: string) => showToast(msg, "success"),
  error: (msg: string) => showToast(msg, "error"),
};

interface OperatorDashboardProps {
  user: FirebaseUser;
  profile: UserProfile;
  listings: Bandb[];
}

const OperatorDashboard = ({
  user,
  profile,
  listings,
}: OperatorDashboardProps) => {
  const [activeTab, setActiveTab] = useState<
    "listings" | "messages" | "ai-sentinel" | "bookings" | "finance" | "promo"
  >("listings");
  const [subTab, setSubTab] = useState<
    "basic" | "facilities" | "rooms" | "media" | "inventory"
  >("basic");
  const [activePromoTab, setActivePromoTab] = useState<"line" | "poster">(
    "line",
  );
  const [allBookings, setAllBookings] = useState<any[]>([]);
  const [selectedBnbId, setSelectedBnbId] = useState<string | null>(null);
  const [editingBnb, setEditingBnb] = useState<Bandb | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [claimCandidate, setClaimCandidate] = useState<Bandb | null>(null);
  const [verificationInput, setVerificationInput] = useState("");
  const [isClaiming, setIsClaiming] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [bankInfo, setBankInfo] = useState({
    bankCode: "",
    branchCode: "",
    accountNo: "",
  });

  const myListings =
    profile.role === "admin" && listings.length > 0
      ? listings
      : listings.filter(
          (l) =>
            l.ownerEmail === `,${user.email},` || l.ownerEmail === user.email,
        );

  useEffect(() => {
    const q = query(collection(db, "bookings"));
    return onSnapshot(q, (s) =>
      setAllBookings(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
    );
  }, []);

  const myBookings = allBookings.filter((b) =>
    myListings.some((l) => l.id === b.bandbId),
  );

  const handleExportToLark = () => {
    const headers = [
      "民宿名稱",
      "房間類型",
      "旅客姓名",
      "聯絡電話",
      "入住日期",
      "退房日期",
      "總金額",
      "平台佣金",
      "訂單狀態",
      "支付方式",
    ];
    const exportData = myBookings; // 使用業者自己的訂單
    const csvContent = [
      headers.join(","),
      ...exportData.map((b) => {
        const bnb = listings.find((l) => l.id === b.bandbId);
        return [
          `"${bnb?.name || "未知"}"`,
          `"${b.roomType}"`,
          `"${b.userName || b.userEmail}"`,
          `"${b.userPhone || ""}"`,
          `"${b.checkInDate}"`,
          `"${b.checkOutDate}"`,
          b.totalAmount || 0,
          b.commissionAmount || 0,
          `"${b.status}"`,
          `"${b.paymentMethod || "線上支付"}"`,
        ].join(",");
      }),
    ].join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
```

- **包含 `export type Booking`**: ❌ 否
- **包含 `checked_in`**: ❌ 否
- \*\*

```

```
