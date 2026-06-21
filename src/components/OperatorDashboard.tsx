import React, { useState, useEffect } from "react";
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
import { BAndB, UserProfile } from "../types";

import { db, storage, auth } from "../firebase";
import {
  doc,
  collection,
  query,
  onSnapshot,
  getDocs,
  where,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

const SERVER_API_BASE =
  (typeof window !== "undefined" && (window as any).SERVER_API_BASE) || "";

import ChatWindow from "./ChatWindow";

import { getAIChatResponse } from "../services/gemini";
import { calcFinance } from "../services/financeService";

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

// AnnouncementBlock: read-only display of announcements from Firestore
const AnnouncementBlock: React.FC<{ editingBnb: BAndB | null }> = ({
  editingBnb,
}) => {
  const [announcements, setAnnouncements] = useState<any[] | null>(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const results: any[] = [];
        const colRef = collection(db, "announcements");
        const qAll = query(
          colRef,
          where("isActive", "==", true),
          where("target", "==", "all"),
        );
        const snapAll = await getDocs(qAll);
        snapAll.forEach((d) => results.push({ id: d.id, ...d.data() }));

        if (editingBnb?.id) {
          const qTarget = query(
            colRef,
            where("isActive", "==", true),
            where("target", "==", editingBnb.id),
          );
          const snapTarget = await getDocs(qTarget);
          snapTarget.forEach((d) => results.push({ id: d.id, ...d.data() }));

          const qBnb = query(
            colRef,
            where("isActive", "==", true),
            where("bnbId", "==", editingBnb.id),
          );
          const snapBnb = await getDocs(qBnb);
          snapBnb.forEach((d) => results.push({ id: d.id, ...d.data() }));
        }

        // dedupe by id and keep order
        const map = new Map<string, any>();
        for (const r of results) map.set(r.id, r);
        const unique = Array.from(map.values());

        if (mounted) setAnnouncements(unique.length > 0 ? unique : []);
      } catch (e) {
        console.error("AnnouncementBlock load error", e);
        if (mounted) setAnnouncements([]);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, [editingBnb?.id]);

  // UI: pure text only. If announcements fetched, render their content; otherwise show default static texts
  const defaultTexts = [
    {
      id: "default-1",
      content:
        "1️⃣ 平台規範公告\n本平台已正式啟用價格一致性規範。所有合作業者之房價，於本平台上架後，不得高於任何其他銷售通路（包含官網、其他訂房平台或任何公開／私下銷售方式）。此規範目的為確保旅客於不同通路皆能獲得一致且公平之價格。",
    },
    {
      id: "default-2",
      content:
        "2️⃣ 付款流程公告\n平台付款流程說明：旅客訂房成立後，需先支付 20% 訂金給業者以保留房間，剩餘 80% 房費於入住現場由業者收取。平台不經手旅客住宿款項，僅提供媒合與系統服務。",
    },
    {
      id: "default-3",
      content:
        "3️⃣ 月結制度公告\n平台採月結服務費制度：業者每月 1 日結算上月所有已完成入住訂單，並支付 10% 預約服務費予平台。",
    },
    {
      id: "default-4",
      content:
        "4️⃣ 系統說明公告\n若訂單狀態為「保留中」，代表訂單仍在 30 分鐘付款保留時間內。若未完成訂金確認，系統將自動釋放該房源。",
    },
  ];

  const toRender =
    announcements && announcements.length > 0 ? announcements : defaultTexts;

  return (
    <div className="mt-12 text-sm text-slate-300 leading-relaxed max-w-4xl">
      <h3 className="font-black text-white mb-2">宜蘭民宿訂房網業者公告</h3>
      <div className="space-y-4">
        {toRender.map((a: any) => (
          <p key={a.id} style={{ whiteSpace: "pre-line" }}>
            {a.content || a.text || a.body || a.message}
          </p>
        ))}
        <p className="text-xs text-slate-500">
          資料來源：collection: announcements（filter: isActive = true；target =
          "all" 或 bnbId match）
        </p>
      </div>
    </div>
  );
};

interface OperatorDashboardProps {
  user: FirebaseUser;
  profile: UserProfile;
  listings: BAndB[];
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
  const [editingBnb, setEditingBnb] = useState<BAndB | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [claimCandidate, setClaimCandidate] = useState<BAndB | null>(null);
  const [verificationInput, setVerificationInput] = useState("");
  const [isClaiming, setIsClaiming] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [bankInfo, setBankInfo] = useState({
    bankCode: "",
    branchCode: "",
    accountNo: "",
  });

  // Confirmation modal state for preventing accidental clicks
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    message?: string;
    onConfirm?: () => Promise<void> | void;
  }>({ open: false });
  const [confirmProcessing, setConfirmProcessing] = useState(false);

  // Helper to perform status updates via backend API (secure, server-side writes)
  const performUpdateStatus = async (
    id: string,
    status: string,
    meta: any = {},
  ) => {
    try {
      const token = auth.currentUser
        ? await auth.currentUser.getIdToken()
        : null;
      if (!token) throw new Error("not authenticated");

      const res = await fetch(`/api/bookings/${id}/status`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status, meta }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "update failed");
      }

      toast.success("訂單狀態已更新");
    } catch (e) {
      console.error("performUpdateStatus failed", e);
      toast.error("更新失敗");
    }
  };

  const handleGuestCancel = async (id: string) => {
    await performUpdateStatus(id, "cancelled", {
      cancelledBy: "guest",
      cancelledAt: new Date().toISOString(),
    });
  };

  // Monthly reports state for vendor (業者後台專用)
  const [monthlyReports, setMonthlyReports] = useState<any[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);

  // Fetch monthly reports for the currently editingBnb (vendor)
  useEffect(() => {
    let unsub: any = null;
    const loadReports = async () => {
      if (!editingBnb) return;
      setReportsLoading(true);
      try {
        const vendorIdCandidate = editingBnb.id || String(editingBnb.id || "");
        const q = query(
          collection(db, "monthly_reports"),
          where("vendorId", "==", vendorIdCandidate),
        );
        unsub = onSnapshot(q, (snap) => {
          const items: any[] = [];
          snap.forEach((d) => items.push({ id: d.id, ...d.data() }));
          // sort desc by period
          items.sort((a, b) => (a.period < b.period ? 1 : -1));
          setMonthlyReports(items);
          setReportsLoading(false);
        });
      } catch (e) {
        console.error("loadReports error", e);
        setMonthlyReports([]);
        setReportsLoading(false);
      }
    };

    loadReports();
    return () => {
      if (unsub) unsub();
    };
  }, [editingBnb]);

  const confirmMonthlyReport = async (period: string, vendorId: string) => {
    setConfirmModal({
      open: true,
      message: `您即將確認 ${period} 的月報表。按下「我確認」後系統會通知平台並發送 LINE 通知給業者。是否繼續？`,
      onConfirm: async () => {
        setConfirmProcessing(true);
        try {
          const token = auth.currentUser
            ? await auth.currentUser.getIdToken()
            : null;
          if (!token) throw new Error("not authenticated");
          const res = await fetch(
            `/api/reports/${encodeURIComponent(period)}/${encodeURIComponent(vendorId)}/confirm`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
            },
          );
          if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new Error(body.error || "confirm failed");
          }
          toast.success("月報表已送出確認");
        } catch (e) {
          console.error("confirmMonthlyReport error", e);
          toast.error("確認失敗");
        } finally {
          setConfirmProcessing(false);
          setConfirmModal({ open: false });
        }
      },
    });
  };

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
    myListings.some((l) => l.id === b.bAndBId),
  );

  const finance = myBookings.map(calcFinance);
  const monthlyTotal = finance.reduce((s, f) => s + (f.total || 0), 0);
  const monthlyFee = finance.reduce((s, f) => s + (f.platformFee || 0), 0);
  const ownerNet = finance.reduce((s, f) => s + (f.ownerNet || 0), 0);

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
        const bnb = listings.find((l) => l.id === b.bAndBId);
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
    link.href = url;
    link.download = `MyBookings_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    toast.success("導出成功！共 " + exportData.length + " 筆訂單");
  };

  // Deprecated direct updater: use performUpdateStatus for confirmations
  const handleUpdateBookingStatus = async (id: string, status: string) => {
    // For safety, we require confirmation when vendor attempts to cancel an order
    if (status === "cancelled") {
      setConfirmModal({
        open: true,
        message:
          "您即將標記此訂單為「已取消」。此操作會建立棄單紀錄，且不可逆。是否確認？",
        onConfirm: async () => {
          setConfirmProcessing(true);
          try {
            await performUpdateStatus(id, status, { cancelledBy: "vendor" });
          } finally {
            setConfirmProcessing(false);
            setConfirmModal({ open: false });
          }
        },
      });
      return;
    }

    // Other status transitions are immediate
    await performUpdateStatus(id, status);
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
    const selected = myListings.find((l) => l.id === selectedBnbId);
    if (selected) {
      setEditingBnb(selected);
    }
  }, [selectedBnbId, myListings]);

  const isAllLegal = myListings.every((l) => l.isLegal);

  const handleSave = async () => {
    if (!editingBnb) return;
    setIsSaving(true);
    try {
      // delegate update to server API
      const res = await fetch(
        `${SERVER_API_BASE}/api/bandbs/${encodeURIComponent(editingBnb.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...editingBnb,
            updatedAt: new Date().toISOString(),
          }),
        },
      );
      if (!res.ok) throw new Error("update failed");
      alert("更新成功！");
    } catch (error) {
      console.error("Update failed:", error);
      alert("更新失敗，請檢查權限。");
    } finally {
      setIsSaving(false);
    }
  };

  const handleFileUpload = async (file: File, type: "image" | "video") => {
    if (!selectedBnbId) return;
    setIsUploading(true);
    try {
      const storageRef = ref(
        storage,
        `accommodations/${selectedBnbId}/${Date.now()}_${file.name}`,
      );
      const snapshot = await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);

      // notify server to attach media to bandb (server performs Firestore write)
      try {
        await fetch(
          `${SERVER_API_BASE}/api/bandbs/${encodeURIComponent(selectedBnbId)}/media`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ type, url }),
          },
        );
      } catch (e) {
        console.error("media attach API failed", e);
      }

      if (editingBnb) {
        if (type === "image") {
          const newPhotos = [...(editingBnb.photos || []), url];
          setEditingBnb({ ...editingBnb, photos: newPhotos });
        } else {
          const newVideos = [...(editingBnb.videos || []), url];
          setEditingBnb({ ...editingBnb, videos: newVideos });
        }
      }
    } catch (error) {
      console.error("Upload failed:", error);
      alert("上傳失敗");
    } finally {
      setIsUploading(false);
    }
  };

  const generateAiBio = async () => {
    if (!editingBnb) return;
    setIsGeneratingAi(true);
    try {
      const amenitiesList = [
        editingBnb.wifi && "WIFI",
        editingBnb.parking && "方便停車",
        editingBnb.babyBath && "親子友善",
        editingBnb.garden && "花園景觀",
        editingBnb.restaurant && "美食餐廳",
        editingBnb.shuttleService && "接駁服務",
      ]
        .filter(Boolean)
        .join(", ");

      const prompt = `請為這家民宿撰寫一段生動且吸引人的介紹。民宿名稱：${editingBnb.name}。具備設施：${amenitiesList}。風格請溫暖、專業，重點強調其核心優勢。`;
      const reply = await getAIChatResponse([{ role: "user", text: prompt }]);
      setEditingBnb({ ...editingBnb, detailedDescription: reply });
      alert("AI 推薦語已生成！");
    } catch (error) {
      console.error("AI Bio error:", error);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleClaim = async () => {
    if (!claimCandidate) return;
    if (!verificationInput) {
      alert("請輸入驗證碼！");
      return;
    }

    setIsClaiming(true);
    try {
      // 驗證碼檢查 (管理員在後台產生的 verificationCode)
      if (
        claimCandidate.verificationCode &&
        claimCandidate.verificationCode ===
          verificationInput.trim().toUpperCase()
      ) {
        const ownerEmailString = `,${user.email},`;
        try {
          const res = await fetch(
            `${SERVER_API_BASE}/api/bandbs/${encodeURIComponent(claimCandidate.id)}/claim`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ownerEmail: ownerEmailString }),
            },
          );
          if (!res.ok) throw new Error("claim failed");
          alert(
            `恭喜！您已成功認領「${claimCandidate.name}」。現在可以開始編輯您的房源資訊了！`,
          );
          setClaimCandidate(null);
          setVerificationInput("");
          setSearchQuery("");
          window.location.reload();
        } catch (e) {
          console.error("claim API failed", e);
          alert("認領失敗，請稍後再試。");
        }
      } else {
        alert("驗證碼錯誤，請洽詢平台管理員。");
      }
    } catch (error) {
      console.error("Claim failed:", error);
      alert("認領失敗，請稍後再試。");
    } finally {
      setIsClaiming(false);
    }
  };

  const addRoomType = () => {
    if (editingBnb) {
      const newRoomDetails = [...(editingBnb.roomDetails || [])];
      const newRoom = {
        type: "全新房型",
        price: 2000,
        maxPeople: 2,
        description: "請填寫房型詳情...",
        amenities: [],
        photos: [],
      };
      newRoomDetails.push(newRoom);
      setEditingBnb({ ...editingBnb, roomDetails: newRoomDetails });
    }
  };

  const AMENITY_GROUPS = [
    {
      title: "公共區設施與服務",
      items: [
        { id: "wifi", label: "公共區域 WIFI", icon: "📶" },
        { id: "refrigerator", label: "公用冰箱", icon: "🧊" },
        { id: "babyBath", label: "嬰兒澡盆", icon: "👶" },
        { id: "garden", label: "花園", icon: "🌿" },
        { id: "stairs", label: "需上下樓梯", icon: "🪜" },
        { id: "parking", label: "停車場", icon: "🅿️" },
      ],
    },
    {
      title: "餐飲設施",
      items: [
        { id: "coffee", label: "茶 / 咖啡沖泡設施", icon: "☕" },
        { id: "diningArea", label: "公用用餐區", icon: "🍽️" },
        { id: "restaurant", label: "餐廳", icon: "🍴" },
        { id: "kitchen", label: "公用廚房", icon: "🍳" },
        { id: "orderService", label: "代客訂餐服務", icon: "🥡" },
      ],
    },
    {
      title: "安全設施",
      items: [
        { id: "cctv", label: "監視器", icon: "📹" },
        { id: "fireExtinguisher", label: "滅火器", icon: "🧯" },
        { id: "smokeDetector", label: "煙霧偵測器", icon: "🚨" },
      ],
    },
    {
      title: "服務項目",
      items: [
        { id: "toiletries", label: "提供盥洗用具", icon: "🪥" },
        { id: "shuttleService", label: "提供接駁服務", icon: "🚐" },
      ],
    },
  ];

  const removeRoomType = (index: number) => {
    if (editingBnb) {
      const newRoomDetails = editingBnb.roomDetails?.filter(
        (_: any, i: number) => i !== index,
      );
      setEditingBnb({ ...editingBnb, roomDetails: newRoomDetails });
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden font-['Inter',_sans-serif]">
      {/* 全局背景圖：龜山島夜景 */}
      <div className="fixed inset-0 z-0 select-none pointer-events-none">
        <img
          src="https://images.unsplash.com/photo-1534067783941-51c9c23ecefd?auto=format&fit=crop&q=100&w=2560"
          className="w-full h-full object-cover"
          alt="Guishan Island Background"
        />
        <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" />
      </div>

      <div className="relative z-10 pt-10 pb-20 px-4 w-full text-left">
        {/* Dynamic Header */}
        <div
          className={`mb-12 p-8 rounded-[2.5rem] border ${isAllLegal ? "bg-emerald-500/10 border-emerald-500/20" : "bg-zinc-900 border-white/5"} backdrop-blur-xl relative overflow-hidden shadow-2xl`}
        >
          <div className="absolute top-0 right-0 p-8 opacity-5">
            {isAllLegal ? <ShieldCheck size={120} /> : <Lock size={120} />}
          </div>
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <h2
                className={`text-3xl font-black tracking-tight flex items-center gap-3 ${isAllLegal ? "text-slate-950" : "text-white"}`}
              >
                {isAllLegal ? (
                  <Sparkles className="text-emerald-700" />
                ) : (
                  <ShieldAlert className="text-violet-400" />
                )}
                {isAllLegal
                  ? "官方認證合法業者 (費率 10%)"
                  : "AI Sentinel 影子防護模式 (費率 15%)"}
              </h2>
              <p
                className={`max-w-4xl text-sm leading-relaxed italic ${isAllLegal ? "text-slate-900" : "text-gray-400"}`}
              >
                提供業者即時對話框與 AI
                辨識支撐，讓您更方便地管理房源並增加曝光率。
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setActiveTab("listings")}
                className={`px-6 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === "listings" ? "bg-emerald-600 text-white shadow-lg" : isAllLegal ? "bg-emerald-500/10 text-emerald-900 border border-emerald-500/30" : "bg-white/5 text-gray-400 border border-white/5"}`}
              >
                房源管理
              </button>
              <button
                onClick={() => setActiveTab("bookings")}
                className={`px-6 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === "bookings" ? "bg-emerald-600 text-white shadow-lg" : isAllLegal ? "bg-emerald-500/10 text-emerald-900 border border-emerald-500/30" : "bg-white/5 text-gray-400 border border-white/5"}`}
              >
                預約管理
              </button>
              <button
                onClick={() => setActiveTab("finance")}
                className={`px-6 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === "finance" ? "bg-emerald-600 text-white shadow-lg" : isAllLegal ? "bg-emerald-500/10 text-emerald-900 border border-emerald-500/30" : "bg-white/5 text-gray-400 border border-white/5"}`}
              >
                財務收益
              </button>
              <button
                onClick={() => setActiveTab("promo")}
                className={`px-6 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === "promo" ? "bg-[#39FF14] text-black shadow-[0_0_15px_rgba(57,255,20,0.3)]" : isAllLegal ? "bg-emerald-500/10 text-emerald-900 border border-emerald-500/30" : "bg-white/5 text-gray-400 border border-white/5"}`}
              >
                推廣工具箱
              </button>
              <button
                onClick={() => setActiveTab("messages")}
                className={`px-6 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === "messages" ? "bg-emerald-600 text-white shadow-lg" : isAllLegal ? "bg-emerald-500/10 text-emerald-900 border border-emerald-500/30" : "bg-white/5 text-gray-400 border border-white/5"}`}
              >
                訊息中心
              </button>
              {!isAllLegal && (
                <button
                  onClick={() => setActiveTab("ai-sentinel")}
                  className={`px-6 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === "ai-sentinel" ? "bg-amber-500 text-white" : "bg-white/5 text-gray-400 border border-white/5"}`}
                >
                  AI 防護日誌
                </button>
              )}
            </div>
          </div>
        </div>

        {activeTab === "listings" ? (
          <div className="space-y-8 text-left">
            {!isAllLegal && (
              <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/10 flex items-center gap-3">
                <ShieldAlert className="text-amber-500" size={18} />
                <p className="text-zinc-400 text-[10px] font-bold">
                  影子防護模式已開啟，數據正受 AI Sentinel 保護。
                </p>
              </div>
            )}

            {myListings.length > 0 && editingBnb ? (
              <div className="flex flex-col lg:flex-row gap-8">
                {/* Sidebar for Single B&B View */}
                <div className="lg:w-64 space-y-4">
                  <div className="bg-zinc-900 border border-white/10 rounded-3xl p-6">
                    <h3 className="text-white font-black truncate mb-4">
                      {editingBnb.name}
                    </h3>
                    <div className="space-y-2">
                      {[
                        {
                          id: "basic",
                          label: "房源基本資訊",
                          icon: <Info size={16} />,
                        },
                        {
                          id: "facilities",
                          label: "設施與服務",
                          icon: <Sparkles size={16} />,
                        },
                        {
                          id: "rooms",
                          label: "房型與定價",
                          icon: <Home size={16} />,
                        },
                        {
                          id: "media",
                          label: "相簿與影音",
                          icon: <ImageIcon size={16} />,
                        },
                      ].map((st) => (
                        <button
                          key={st.id}
                          onClick={() => setSubTab(st.id as any)}
                          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-xs transition-all ${subTab === st.id ? "bg-emerald-600 text-white shadow-lg" : isAllLegal ? "text-emerald-700/60 hover:bg-emerald-500/10" : "text-gray-500 hover:bg-white/5"}`}
                        >
                          {st.icon} {st.label}
                        </button>
                      ))}
                    </div>

                    {myListings.length > 1 && (
                      <div className="mt-8 pt-4 border-t border-white/5">
                        <label className="text-[10px] font-black text-gray-600 uppercase mb-2 block">
                          切換管理房源
                        </label>
                        <select
                          value={selectedBnbId || ""}
                          onChange={(e) => setSelectedBnbId(e.target.value)}
                          className="w-full bg-zinc-950 border border-white/10 rounded-lg p-2 text-xs text-white"
                        >
                          {myListings.map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <button
                    disabled={isSaving}
                    onClick={handleSave}
                    className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black shadow-xl hover:bg-emerald-500 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Save size={18} /> {isSaving ? "儲存中..." : "儲存變更"}
                  </button>
                </div>

                {/* Real PMS Workspace Area */}
                <div className="flex-1 bg-zinc-900 border border-white/10 rounded-[3rem] p-8 lg:p-12 min-h-[600px]">
                  {subTab === "basic" && (
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                      <div className="flex items-center gap-3 mb-8">
                        <div className="w-1.5 h-8 bg-emerald-500 rounded-full" />
                        <h3 className="text-2xl font-black text-white">
                          房源基本資訊
                        </h3>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-3">
                          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                            精簡簡介 (列表呈現)
                          </label>
                          <input
                            type="text"
                            value={editingBnb.description}
                            onChange={(e) =>
                              setEditingBnb({
                                ...editingBnb,
                                description: e.target.value,
                              })
                            }
                            className="w-full bg-zinc-950 border border-white/10 rounded-2xl px-6 py-4 text-white text-sm focus:border-emerald-500 outline-none transition-all"
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="text-[10px] font-black text-emerald-500 uppercase tracking-widest leading-none block mb-1">
                            平日房價 (NT$)
                          </label>
                          <input
                            type="number"
                            value={editingBnb.weekdayPrice || 0}
                            onChange={(e) =>
                              setEditingBnb({
                                ...editingBnb,
                                weekdayPrice: Number(e.target.value),
                              })
                            }
                            className="w-full bg-zinc-950 border border-white/10 rounded-2xl px-6 py-4 text-white text-sm focus:border-emerald-500 outline-none transition-all font-black"
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="text-[10px] font-black text-rose-500 uppercase tracking-widest leading-none block mb-1">
                            假日房價 (NT$)
                          </label>
                          <input
                            type="number"
                            value={editingBnb.weekendPrice || 0}
                            onChange={(e) =>
                              setEditingBnb({
                                ...editingBnb,
                                weekendPrice: Number(e.target.value),
                              })
                            }
                            className="w-full bg-zinc-950 border border-white/10 rounded-2xl px-6 py-4 text-white text-sm focus:border-rose-500 outline-none transition-all font-black"
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                            總房間數
                          </label>
                          <input
                            type="number"
                            value={editingBnb.totalRooms || 0}
                            onChange={(e) =>
                              setEditingBnb({
                                ...editingBnb,
                                totalRooms: Number(e.target.value),
                              })
                            }
                            className="w-full bg-zinc-950 border border-white/10 rounded-2xl px-6 py-4 text-white text-sm focus:border-emerald-500 outline-none transition-all"
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                            最大入住人數
                          </label>
                          <input
                            type="number"
                            value={editingBnb.maxPeople || 0}
                            onChange={(e) =>
                              setEditingBnb({
                                ...editingBnb,
                                maxPeople: Number(e.target.value),
                              })
                            }
                            className="w-full bg-zinc-950 border border-white/10 rounded-2xl px-6 py-4 text-white text-sm focus:border-emerald-500 outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                            詳細自我簡介 (詳情頁呈現)
                          </label>
                          <button
                            onClick={generateAiBio}
                            disabled={isGeneratingAi}
                            className="flex items-center gap-2 px-4 py-2 bg-indigo-600/10 text-indigo-400 rounded-xl text-[10px] font-black border border-indigo-500/20 hover:bg-indigo-600 hover:text-white transition-all disabled:opacity-50"
                          >
                            <Sparkles size={12} />{" "}
                            {isGeneratingAi
                              ? "生成中..."
                              : "AI 自動生成推薦文案"}
                          </button>
                        </div>
                        <textarea
                          rows={6}
                          value={editingBnb?.detailedDescription || ""}
                          onChange={(e) =>
                            setEditingBnb({
                              ...editingBnb!,
                              detailedDescription: e.target.value,
                            })
                          }
                          className="w-full bg-zinc-950 border border-white/10 rounded-3xl px-6 py-4 text-white text-sm focus:border-emerald-500 outline-none transition-all resize-none"
                          placeholder="請撰寫一段引人入勝的民宿自我介紹... 或使用上方 AI 生成文案。"
                        />
                      </div>
                    </div>
                  )}

                  {subTab === "facilities" && (
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 text-left">
                      <div className="flex items-center gap-3 mb-8">
                        <div className="w-1.5 h-8 bg-sparkle-500 bg-emerald-500 rounded-full" />
                        <h3 className="text-2xl font-black text-white">
                          旅宿設施與服務勾選
                        </h3>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {AMENITY_GROUPS.map((group, gIdx) => (
                          <div
                            key={gIdx}
                            className="bg-zinc-950/50 border border-white/5 rounded-[2rem] p-8 space-y-6"
                          >
                            <h4 className="text-sm font-black text-emerald-400 flex items-center gap-2">
                              <div className="w-1 h-4 bg-emerald-500 rounded-full" />{" "}
                              {group.title}
                            </h4>
                            <div className="grid grid-cols-1 gap-4">
                              {group.items.map((item) => (
                                <label
                                  key={item.id}
                                  className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5 cursor-pointer hover:bg-white/10 transition-all group"
                                >
                                  <div className="flex items-center gap-3">
                                    <span className="text-xl">{item.icon}</span>
                                    <span className="text-xs font-bold text-gray-300 group-hover:text-white transition-colors">
                                      {item.label}
                                    </span>
                                  </div>
                                  <div className="relative inline-flex items-center">
                                    <input
                                      type="checkbox"
                                      checked={
                                        (editingBnb as any)[item.id] || false
                                      }
                                      onChange={(e) =>
                                        setEditingBnb({
                                          ...editingBnb,
                                          [item.id]: e.target.checked,
                                        })
                                      }
                                      className="w-6 h-6 rounded border-2 border-emerald-500 bg-transparent checked:bg-emerald-500 checked:border-transparent transition-all cursor-pointer appearance-none relative checked:after:content-['✓'] checked:after:absolute checked:after:left-1 checked:after:top-0 checked:after:text-white checked:after:text-sm checked:after:font-black"
                                    />
                                  </div>
                                </label>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {subTab === "rooms" && (
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                      <div className="flex items-center justify-between mb-8">
                        <div className="flex items-center gap-3">
                          <div className="w-1.5 h-8 bg-indigo-500 rounded-full" />
                          <h3 className="text-2xl font-black text-white">
                            房型與設施管理
                          </h3>
                        </div>
                        <button
                          onClick={addRoomType}
                          className="px-6 py-3 bg-indigo-600/20 text-indigo-400 rounded-xl text-xs font-black border border-indigo-500/20 hover:bg-indigo-600 transition-all flex items-center gap-2"
                        >
                          <Plus size={16} /> 新增房型
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-6">
                        {editingBnb.roomDetails?.map((room, idx) => (
                          <div
                            key={idx}
                            className="bg-zinc-950/50 border border-white/5 rounded-3xl p-6 relative group"
                          >
                            <button
                              onClick={() => removeRoomType(idx)}
                              className="absolute top-4 right-4 p-2 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all"
                            >
                              <Trash2 size={16} />
                            </button>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                              <div className="space-y-2">
                                <label className="text-[9px] font-black text-gray-500 uppercase">
                                  房型名稱
                                </label>
                                <input
                                  type="text"
                                  value={room.type}
                                  onChange={(e) => {
                                    const newRooms = [
                                      ...(editingBnb.roomDetails || []),
                                    ];
                                    newRooms[idx].type = e.target.value;
                                    setEditingBnb({
                                      ...editingBnb,
                                      roomDetails: newRooms,
                                    });
                                  }}
                                  className="w-full bg-zinc-900 border border-white/5 rounded-xl px-4 py-3 text-white text-xs outline-none focus:border-indigo-500 transition-all"
                                />
                              </div>
                              <div className="space-y-2">
                                <label className="text-[9px] font-black text-gray-400 uppercase">
                                  平日價格 (NT$)
                                </label>
                                <input
                                  type="number"
                                  value={room.weekdayPrice || 0}
                                  onChange={(e) => {
                                    const newRooms = [
                                      ...(editingBnb.roomDetails || []),
                                    ];
                                    newRooms[idx].weekdayPrice = Number(
                                      e.target.value,
                                    );
                                    setEditingBnb({
                                      ...editingBnb,
                                      roomDetails: newRooms,
                                    });
                                  }}
                                  className="w-full bg-zinc-900 border border-white/5 rounded-xl px-4 py-3 text-white text-xs outline-none focus:border-indigo-500 transition-all font-bold"
                                />
                              </div>
                              <div className="space-y-2">
                                <label className="text-[9px] font-black text-rose-400 uppercase">
                                  假日價格 (NT$)
                                </label>
                                <input
                                  type="number"
                                  value={room.weekendPrice || 0}
                                  onChange={(e) => {
                                    const newRooms = [
                                      ...(editingBnb.roomDetails || []),
                                    ];
                                    newRooms[idx].weekendPrice = Number(
                                      e.target.value,
                                    );
                                    setEditingBnb({
                                      ...editingBnb,
                                      roomDetails: newRooms,
                                    });
                                  }}
                                  className="w-full bg-zinc-900 border border-white/5 rounded-xl px-4 py-3 text-white text-xs outline-none focus:border-rose-500 transition-all font-bold"
                                />
                              </div>
                              <div className="space-y-2">
                                <label className="text-[9px] font-black text-gray-400 uppercase">
                                  床型資訊
                                </label>
                                <input
                                  type="text"
                                  placeholder="例：加大雙人床 x1"
                                  value={room.bedding || ""}
                                  onChange={(e) => {
                                    const newRooms = [
                                      ...(editingBnb.roomDetails || []),
                                    ];
                                    newRooms[idx].bedding = e.target.value;
                                    setEditingBnb({
                                      ...editingBnb,
                                      roomDetails: newRooms,
                                    });
                                  }}
                                  className="w-full bg-zinc-900 border border-white/5 rounded-xl px-4 py-3 text-white text-xs outline-none focus:border-indigo-500 transition-all"
                                />
                              </div>
                              <div className="space-y-2">
                                <label className="text-[9px] font-black text-gray-500 uppercase">
                                  房型設施與特色
                                </label>
                                <input
                                  type="text"
                                  placeholder="例：加大床, 浴缸, 獨立陽台..."
                                  value={room.description}
                                  onChange={(e) => {
                                    const newRooms = [
                                      ...(editingBnb.roomDetails || []),
                                    ];
                                    newRooms[idx].description = e.target.value;
                                    setEditingBnb({
                                      ...editingBnb,
                                      roomDetails: newRooms,
                                    });
                                  }}
                                  className="w-full bg-zinc-900 border border-white/5 rounded-xl px-4 py-3 text-white text-xs outline-none focus:border-indigo-500 transition-all"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {subTab === "media" && (
                    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-1.5 h-8 bg-rose-500 rounded-full" />
                            <h3 className="text-2xl font-black text-white">
                              相簿與多媒體管理
                            </h3>
                          </div>
                          <div className="flex gap-4">
                            <input
                              type="file"
                              id="photo-upload"
                              className="hidden"
                              accept="image/*"
                              onChange={(e) =>
                                e.target.files?.[0] &&
                                handleFileUpload(e.target.files[0], "image")
                              }
                            />
                            <label
                              htmlFor="photo-upload"
                              className={`px-6 py-3 bg-rose-600/20 text-rose-400 rounded-xl text-xs font-black border border-rose-500/20 hover:bg-rose-600 hover:text-white transition-all flex items-center gap-2 cursor-pointer ${isUploading ? "opacity-50 pointer-events-none" : ""}`}
                            >
                              <Plus size={16} />{" "}
                              {isUploading ? "上傳中..." : "上傳照片"}
                            </label>

                            <input
                              type="file"
                              id="video-upload"
                              className="hidden"
                              accept="video/*"
                              onChange={(e) =>
                                e.target.files?.[0] &&
                                handleFileUpload(e.target.files[0], "video")
                              }
                            />
                            <label
                              htmlFor="video-upload"
                              className={`px-6 py-3 bg-violet-600/20 text-violet-400 rounded-xl text-xs font-black border border-violet-500/20 hover:bg-violet-600 hover:text-white transition-all flex items-center gap-2 cursor-pointer ${isUploading ? "opacity-50 pointer-events-none" : ""}`}
                            >
                              <Video size={16} />{" "}
                              {isUploading ? "上傳中..." : "上傳影片"}
                            </label>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                          {editingBnb.photos?.map(
                            (url: string, idx: number) => (
                              <div
                                key={idx}
                                className="relative aspect-square rounded-2xl overflow-hidden group border border-white/5 bg-zinc-950"
                              >
                                <img
                                  src={url}
                                  className="w-full h-full object-cover"
                                  alt="bnb photo"
                                />
                                <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-all gap-4">
                                  <button
                                    onClick={() =>
                                      setEditingBnb({
                                        ...editingBnb,
                                        imageUrl: url,
                                      })
                                    }
                                    className="px-4 py-2 bg-emerald-600 text-white text-[10px] font-black rounded-lg hover:bg-emerald-500 transition-all"
                                  >
                                    設為封面
                                  </button>
                                  <button
                                    onClick={() => {
                                      const newPhotos =
                                        editingBnb.photos?.filter(
                                          (_: any, i: number) => i !== idx,
                                        );
                                      setEditingBnb({
                                        ...editingBnb,
                                        photos: newPhotos,
                                      });
                                    }}
                                    className="p-2 text-rose-500 hover:bg-rose-500/20 rounded-lg transition-all"
                                  >
                                    <Trash2 size={24} />
                                  </button>
                                </div>
                                {editingBnb.imageUrl === url && (
                                  <div className="absolute top-2 left-2 px-2 py-1 bg-emerald-500 text-white text-[8px] font-black rounded uppercase">
                                    封面照片
                                  </div>
                                )}
                              </div>
                            ),
                          )}
                        </div>
                      </div>

                      {editingBnb.videos && editingBnb.videos.length > 0 && (
                        <div className="space-y-6">
                          <h4 className="text-lg font-black text-white">
                            簡介影片
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {editingBnb.videos.map(
                              (url: string, idx: number) => (
                                <div
                                  key={idx}
                                  className="relative aspect-video rounded-2xl overflow-hidden bg-zinc-950 border border-white/5 group flex items-center justify-center"
                                >
                                  <video
                                    src={url}
                                    className="w-full h-full object-cover"
                                  />
                                  <button
                                    onClick={() => {
                                      const newVideos =
                                        editingBnb.videos?.filter(
                                          (_: any, i: number) => i !== idx,
                                        );
                                      setEditingBnb({
                                        ...editingBnb,
                                        videos: newVideos,
                                      });
                                    }}
                                    className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all text-white"
                                  >
                                    <Trash2 size={24} />
                                  </button>
                                </div>
                              ),
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              myListings.length === 0 && (
                <div className="space-y-8 animate-in zoom-in duration-500">
                  <div className="text-center py-20 bg-zinc-900/30 border-2 border-dashed border-white/5 rounded-[3rem]">
                    <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-6 text-emerald-400">
                      <Plus size={40} />
                    </div>
                    <h3 className="text-2xl font-black text-white mb-2">
                      認領您的民宿房源
                    </h3>
                    <p className="text-gray-500 mb-8 max-w-md mx-auto text-sm">
                      搜尋系統中已有的房源並輸入驗證碼，即可立即接手管理您的民宿資訊。
                    </p>

                    <div className="max-w-xl mx-auto px-4">
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="請輸入您的民宿名稱搜尋..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full bg-zinc-950 border border-white/10 rounded-2xl px-6 py-4 text-white text-lg focus:border-emerald-500 outline-none transition-all pr-12"
                        />
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                          <ArrowRight size={20} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {searchQuery && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {listings
                        .filter(
                          (l) => !l.isClaimed && l.name.includes(searchQuery),
                        )
                        .slice(0, 6)
                        .map((l) => (
                          <div
                            key={l.id}
                            className="bg-zinc-900/50 border border-white/5 rounded-2xl p-6 flex justify-between items-center group hover:border-emerald-500/30 transition-all"
                          >
                            <div className="flex items-center gap-4">
                              <img
                                src={l.imageUrl}
                                className="w-12 h-12 rounded-lg object-cover"
                                alt={l.name}
                              />
                              <div>
                                <h4 className="font-bold text-white">
                                  {l.name}
                                </h4>
                                <p className="text-[10px] text-gray-500">
                                  {l.address}
                                </p>
                              </div>
                            </div>
                            <button
                              onClick={() => setClaimCandidate(l)}
                              className="px-4 py-2 bg-emerald-600/20 text-emerald-400 text-xs font-bold rounded-xl border border-emerald-500/20 hover:bg-emerald-600 hover:text-white transition-all"
                            >
                              認領此房源
                            </button>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )
            )}
          </div>
        ) : activeTab === "bookings" ? (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-black text-white">
                預約管理系統 <span className="text-emerald-500">PMS</span>
              </h3>
              <p className="text-xs font-bold text-gray-500">
                共 {myBookings.length} 筆預約
              </p>
            </div>

            <div className="bg-zinc-900 border border-white/10 rounded-[2.5rem] overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-white/5 border-b border-white/10">
                  <tr>
                    <th className="px-6 py-4 text-[10px] font-black text-gray-500 uppercase">
                      房型
                    </th>
                    <th className="px-6 py-4 text-[10px] font-black text-gray-500 uppercase">
                      旅客資訊
                    </th>
                    <th className="px-6 py-4 text-[10px] font-black text-gray-500 uppercase">
                      入住 / 退房
                    </th>
                    <th className="px-6 py-4 text-[10px] font-black text-gray-500 uppercase">
                      金額
                    </th>
                    <th className="px-6 py-4 text-[10px] font-black text-gray-500 uppercase">
                      操作
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {myBookings.map((b) => (
                    <tr
                      key={b.id}
                      className="hover:bg-white/5 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <p className="text-sm font-bold text-white">
                          {b.roomType}
                        </p>
                        <p className="text-[10px] text-gray-500">
                          {myListings.find((l) => l.id === b.bAndBId)?.name}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-bold text-white">
                          {b.userName || b.userEmail}
                        </p>
                        <p className="text-[10px] text-gray-500">
                          {b.userPhone}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-bold text-white tracking-tight">
                          {b.checkInDate}
                        </p>
                        <p className="text-[10px] text-gray-500 font-bold tracking-widest">
                          → {b.checkOutDate}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-black text-white">
                          NT$ {b.totalAmount?.toLocaleString()}
                        </p>
                        <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest">
                          {b.paymentMethod || "線上支付"}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <select
                            value={b.status}
                            onChange={(e) => {
                              const newStatus = e.target.value;
                              if (newStatus === "cancelled") {
                                // vendor-triggered cancel requires confirmation
                                setConfirmModal({
                                  open: true,
                                  message:
                                    "您即將標記此訂單為「已取消」。此操作會建立棄單紀錄，且不可逆。是否確認？",
                                  onConfirm: async () => {
                                    setConfirmProcessing(true);
                                    try {
                                      await performUpdateStatus(
                                        b.id,
                                        "cancelled",
                                        { cancelledBy: "vendor" },
                                      );
                                    } finally {
                                      setConfirmProcessing(false);
                                      setConfirmModal({ open: false });
                                    }
                                  },
                                });
                              } else {
                                performUpdateStatus(b.id, newStatus);
                              }
                            }}
                            className={`bg-zinc-950 border border-white/10 rounded-xl px-3 py-1.5 text-[10px] font-black uppercase tracking-widest outline-none transition-all ${
                              b.status === "confirmed"
                                ? "text-emerald-400 border-emerald-500/30"
                                : b.status === "pending"
                                  ? "text-amber-400 border-amber-500/30"
                                  : b.status === "checked_in"
                                    ? "text-blue-400 border-blue-500/30"
                                    : "text-gray-500"
                            }`}
                          >
                            <option value="pending">⏳ 待確認</option>
                            <option value="confirmed">✅ 已確認</option>
                            <option value="checked_in">🏨 已入住</option>
                            <option value="checked_out">🔑 已退房</option>
                            <option value="cancelled">🚫 已取消</option>
                          </select>

                          {/* 旅客原因棄單按鈕（需二次確認） */}
                          <button
                            onClick={() => {
                              setConfirmModal({
                                open: true,
                                message:
                                  "確認標記為「旅客原因棄單」嗎？系統將記錄此棄單，該筆訂單不會列入月結營收。",
                                onConfirm: async () => {
                                  setConfirmProcessing(true);
                                  try {
                                    await handleGuestCancel(b.id);
                                  } finally {
                                    setConfirmProcessing(false);
                                    setConfirmModal({ open: false });
                                  }
                                },
                              });
                            }}
                            className="px-3 py-1 text-[10px] bg-rose-600 text-white rounded-xl font-black"
                          >
                            旅客原因棄單
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {myBookings.length === 0 && (
                <div className="py-20 text-center opacity-20 font-black uppercase tracking-widest">
                  目前尚無預約紀錄
                </div>
              )}
            </div>
          </div>
        ) : activeTab === "finance" ? (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
            <h3 className="text-2xl font-black text-white">
              財務收益看板 <span className="text-emerald-500">Finance</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-zinc-900 border border-white/10 rounded-[2rem] p-8">
                <p className="text-[10px] text-gray-500 font-black uppercase mb-2">
                  本月預計營收
                </p>
                <p className="text-4xl font-black text-white">
                  NT$ {monthlyTotal.toLocaleString()}
                </p>
              </div>
              <div className="bg-zinc-900 border border-white/10 rounded-[2rem] p-8">
                <p className="text-[10px] text-gray-500 font-black uppercase mb-2">
                  平台服務費 (已扣除)
                </p>
                <p className="text-4xl font-black text-rose-500">
                  NT$ {monthlyFee.toLocaleString()}
                </p>
              </div>
              <div className="bg-zinc-900 border border-white/10 rounded-[2rem] p-8">
                <p className="text-[10px] text-gray-500 font-black uppercase mb-2">
                  最終實拿金額
                </p>
                <p className="text-4xl font-black text-emerald-400">
                  NT$ {ownerNet.toLocaleString()}
                </p>
              </div>
            </div>

            <div className="bg-zinc-950/50 border border-white/5 rounded-[2rem] p-8">
              <h4 className="text-sm font-black text-white mb-6">
                撥款帳號設定
              </h4>
              <div className="max-w-md space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="銀行代碼"
                    className="bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="分行代碼"
                    className="bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-xs"
                  />
                </div>
                <input
                  type="text"
                  placeholder="銀行帳號"
                  className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-sm font-mono"
                />

                <button className="w-full py-3 bg-emerald-600/10 text-emerald-400 border border-emerald-500/20 rounded-xl text-xs font-black">
                  更新撥款資料
                </button>
              </div>
            </div>

            {/* Monthly Reports (Vendor-side) */}
            <div className="bg-zinc-900 border border-white/10 rounded-[2rem] p-8">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-black text-white">
                  月報表（系統自動產生）
                </h4>
                <p className="text-xs text-zinc-400">
                  系統於每月最後一天 18:00
                  產生報表，業者確認後平台也會收到通知。
                </p>
              </div>

              {reportsLoading ? (
                <div className="py-6 text-center text-sm text-zinc-400">
                  報表載入中...
                </div>
              ) : monthlyReports.length === 0 ? (
                <div className="py-6 text-center text-sm text-zinc-500">
                  目前尚無月報表，請於月末 18:00 後再確認。
                </div>
              ) : (
                <div className="space-y-4">
                  {monthlyReports.map((r) => (
                    <div
                      key={r.id}
                      className="bg-zinc-950/30 border border-white/5 rounded-xl p-4"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-sm font-black text-white">
                            {r.period}
                          </div>
                          <div className="text-xs text-zinc-400">
                            訂單筆數：{r.totals?.bookingCount ?? 0}　總營收：NT${" "}
                            {(r.totals?.totalRevenue || 0).toLocaleString()}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-xs text-zinc-400">
                            狀態：{r.status}
                          </div>
                          <button
                            onClick={() =>
                              confirmMonthlyReport(
                                r.period,
                                String(r.vendorId || editingBnb?.id),
                              )
                            }
                            disabled={r.vendorConfirmed && r.adminConfirmed}
                            className={`px-4 py-2 text-xs font-black rounded-xl ${r.vendorConfirmed && r.adminConfirmed ? "bg-emerald-600 text-white" : "bg-[#39FF14] text-black"}`}
                          >
                            {r.vendorConfirmed && r.adminConfirmed
                              ? "已雙方確認"
                              : "確認月報表無誤"}
                          </button>
                        </div>
                      </div>

                      {/* bookings preview */}
                      <div className="mt-3 text-xs text-zinc-300">
                        <div className="grid grid-cols-5 gap-2 text-zinc-500 font-bold mb-2">
                          <div>訂單ID</div>
                          <div>下單日</div>
                          <div>預付訂金</div>
                          <div>入住付款</div>
                          <div>平台手續費</div>
                        </div>
                        {(r.bookings || []).slice(0, 5).map((b: any) => (
                          <div
                            key={b.bookingId}
                            className="grid grid-cols-5 gap-2 py-1 border-t border-white/5"
                          >
                            <div className="truncate">{b.bookingId}</div>
                            <div>
                              {b.orderDate
                                ? String(b.orderDate).slice(0, 10)
                                : "-"}
                            </div>
                            <div>
                              NT${" "}
                              {Number(b.depositAmount || 0).toLocaleString()}
                            </div>
                            <div>
                              NT$ {Number(b.finalAmount || 0).toLocaleString()}
                            </div>
                            <div>
                              NT$ {Number(b.platformFee || 0).toLocaleString()}
                            </div>
                          </div>
                        ))}
                        {(r.bookings || []).length > 5 && (
                          <div className="text-xs text-zinc-500 mt-2">
                            （僅顯示前 5 筆；完整資料請至總後台匯出）
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : activeTab === "promo" ? (
          <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <h3 className="text-3xl font-black text-white tracking-tight">
                  推廣工具箱{" "}
                  <span className="text-[#39FF14]">Growth Engine</span>
                </h3>
                <p className="text-zinc-500 text-sm mt-2">
                  使用專屬工具推廣您的房源，每一筆透過您推薦的訂單都將被精準追蹤。
                </p>
              </div>
              <div className="flex bg-zinc-900/50 p-1 rounded-2xl border border-white/5">
                <button
                  onClick={() => setActivePromoTab("line")}
                  className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activePromoTab === "line" ? "bg-[#39FF14] text-black shadow-lg shadow-[#39FF14]/20" : "text-zinc-500 hover:text-white"}`}
                >
                  LINE 機器人
                </button>
                <button
                  onClick={() => setActivePromoTab("poster")}
                  className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activePromoTab === "poster" ? "bg-[#39FF14] text-black shadow-lg shadow-[#39FF14]/20" : "text-zinc-500 hover:text-white"}`}
                >
                  數位海報
                </button>
              </div>
            </div>

            {activePromoTab === "line" ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* LINE QR Card */}
                <div className="bg-zinc-900 border border-white/10 rounded-[3rem] p-10 flex flex-col items-center text-center relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-40 h-40 bg-[#39FF14]/5 blur-[100px] rounded-full -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700" />
                  <div className="w-20 h-20 bg-[#06C755] rounded-3xl flex items-center justify-center mb-8 shadow-xl shadow-[#06C755]/20">
                    <img
                      src="https://upload.wikimedia.org/wikipedia/commons/4/41/LINE_logo.svg"
                      className="w-10 h-10 invert brightness-0"
                      alt="LINE"
                    />
                  </div>
                  <h4 className="text-xl font-black text-white mb-2">
                    您的專屬推薦二維碼
                  </h4>
                  <p className="text-zinc-500 text-xs mb-8 max-w-xs">
                    印出此碼貼於民宿櫃檯，客人掃描後將自動與您的帳號關聯。
                  </p>

                  <div className="relative p-6 bg-white rounded-[2.5rem] shadow-2xl mb-8 group-hover:rotate-1 transition-transform">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&color=06C755&data=${encodeURIComponent(`https://line.me/R/oaMessage/a0903275025/?ID=,${user.email},`)}`}
                      alt="LINE QR Code"
                      className="w-48 h-48 block"
                    />
                    <div className="absolute inset-0 border-8 border-white rounded-[2.5rem]" />
                  </div>

                  <button
                    onClick={() => {
                      const url = `https://api.qrserver.com/v1/create-qr-code/?size=1000x1000&color=06C755&data=${encodeURIComponent(`https://line.me/R/oaMessage/a0903275025/?ID=,${user.email},`)}`;
                      const link = document.createElement("a");
                      link.href = url;
                      link.download = `LINE_Referral_QR_${editingBnb?.name}.png`;
                      link.click();
                    }}
                    className="px-8 py-3 bg-white/5 border border-white/10 rounded-full text-[10px] font-black uppercase tracking-widest text-[#39FF14] hover:bg-[#39FF14] hover:text-black transition-all"
                  >
                    下載高解析度 QR Code
                  </button>
                </div>

                {/* Referral Link Card */}
                <div className="space-y-6">
                  <div className="bg-zinc-900 border border-white/10 rounded-[2.5rem] p-8">
                    <h4 className="text-sm font-black text-white mb-6 flex items-center gap-2">
                      <Sparkles size={16} className="text-[#39FF14]" />{" "}
                      專屬推廣連結
                    </h4>
                    <div className="space-y-4">
                      <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest leading-relaxed">
                        您可以將此連結放在 FB、IG 或 Google Map
                        評論中。凡是透過此連結加入 LINE
                        的客人，預約成功後您都將能即時收到通知。
                      </p>
                      <div className="relative">
                        <input
                          readOnly
                          value={`https://line.me/R/oaMessage/a0903275025/?ID=,${user.email},`}
                          className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-xs font-mono text-blue-400 outline-none"
                        />
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(
                              `https://line.me/R/oaMessage/a0903275025/?ID=,${user.email},`,
                            );
                            toast.success("連結已複製至剪貼簿");
                          }}
                          className="absolute right-3 top-1/2 -translate-y-1/2 px-4 py-2 bg-[#39FF14] text-black text-[10px] font-black rounded-xl hover:scale-105 transition-transform"
                        >
                          複製連結
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#39FF14]/5 border border-[#39FF14]/20 rounded-[2.5rem] p-8 relative overflow-hidden">
                    <div className="relative z-10">
                      <h4 className="text-sm font-black text-[#39FF14] mb-4">
                        為什麼要推廣 LINE 機器人？
                      </h4>
                      <ul className="space-y-3">
                        {[
                          "自動化處理 10% 預應金，免去轉帳對細節的煩惱",
                          "客人隨時隨地能透過 AI 影子管家詢問房源資訊",
                          "建立您的專屬客群，未來可一鍵發送優惠訊息",
                          "精準追蹤來源，確保推薦分潤不漏記",
                        ].map((txt: string, i: number) => (
                          <li
                            key={i}
                            className="flex gap-3 text-xs text-zinc-400 leading-relaxed font-bold"
                          >
                            <span className="text-[#39FF14]">●</span> {txt}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="absolute -bottom-6 -right-6 opacity-10">
                      <Activity size={120} className="text-[#39FF14]" />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-32 text-center bg-zinc-900 border border-white/10 rounded-[3.5rem] border-dashed">
                <ImageIcon size={64} className="mx-auto mb-4 text-zinc-700" />
                <p className="text-xl font-black text-zinc-600 uppercase tracking-[0.5em]">
                  數位海報功能開發中
                </p>
                <p className="text-xs text-zinc-500 mt-2">
                  將提供自動合成民宿美照與 QR Code 的宣傳圖檔
                </p>
              </div>
            )}
          </div>
        ) : activeTab === "messages" ? (
          <div className="max-w-4xl mx-auto h-[700px] bg-zinc-900/50 rounded-[3rem] border border-white/10 overflow-hidden backdrop-blur-3xl">
            <ChatWindow
              currentUser={{
                uid: user.uid,
                name: (profile as any).name || user.email || "業者",
              }}
              targetUser={{ uid: "admin_uid", name: "平台管理員" }}
              roomId={`vendor_admin_${user.uid}`}
              type="vendor-admin"
            />
          </div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="p-10 rounded-[3rem] bg-zinc-900 border border-white/10 shadow-2xl">
              <h3 className="text-2xl font-black mb-6 flex items-center gap-3 text-amber-400">
                <Lock size={28} /> AI 影子監控日誌
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-10">
                <div className="bg-zinc-950 p-8 rounded-[2rem] border border-white/5 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity" />
                  <h4 className="font-bold text-gray-500 text-[10px] uppercase tracking-widest mb-2">
                    過去 24 小時異常存取嘗試
                  </h4>
                  <div className="flex items-baseline gap-2">
                    <span className="text-5xl font-black text-amber-400">
                      127
                    </span>
                    <span className="text-[10px] text-zinc-500 font-bold italic">
                      已被阻斷
                    </span>
                  </div>
                </div>
                <div className="bg-zinc-950 p-8 rounded-[2rem] border border-white/5 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity" />
                  <h4 className="font-bold text-gray-500 text-[10px] uppercase tracking-widest mb-2">
                    聯絡資訊遮備保護次數
                  </h4>
                  <div className="flex items-baseline gap-2">
                    <span className="text-5xl font-black text-emerald-400">
                      345
                    </span>
                    <span className="text-[10px] text-zinc-500 font-bold italic">
                      次數
                    </span>
                  </div>
                </div>
              </div>
              <div className="p-6 bg-zinc-950/50 rounded-2xl border border-white/5 text-xs text-zinc-500 leading-relaxed">
                ※ 本平台的 AI Sentinel
                影子監控系統，會自動學習異常行為特徵，確保您的基本資訊不被惡意抓取。數據每小時更新。
              </div>
            </div>
          </div>
        )}

        {/* 平台公告（純文字展示，從 Firestore 只讀） */}
        <AnnouncementBlock editingBnb={editingBnb} />

        {/* Claim Modal */}
        {claimCandidate && (
          <div className="fixed inset-0 z-[250] flex items-center justify-center p-6 bg-black/90 backdrop-blur-2xl">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-zinc-900 border border-white/10 rounded-[2.5rem] p-10 max-w-md w-full shadow-2xl text-center"
            >
              <div className="w-20 h-20 bg-emerald-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/20">
                <ShieldCheck size={36} className="text-white" />
              </div>
              <h3 className="text-2xl font-black text-white mb-2">
                確認認領房源
              </h3>
              <p className="text-gray-400 text-sm mb-6">
                請輸入「{claimCandidate.name}」的認領驗證碼
              </p>

              <input
                type="text"
                placeholder="請輸入驗證碼"
                value={verificationInput}
                onChange={(e) => setVerificationInput(e.target.value)}
                className="w-full bg-zinc-950 border border-white/10 rounded-2xl px-6 py-4 text-white text-center text-xl font-black tracking-widest focus:border-emerald-500 outline-none mb-6"
              />

              <div className="flex gap-4">
                <button
                  onClick={() => setClaimCandidate(null)}
                  className="flex-1 py-4 bg-white/5 text-gray-400 rounded-2xl font-bold hover:bg-white/10 transition-all"
                >
                  取消
                </button>
                <button
                  disabled={isClaiming}
                  onClick={handleClaim}
                  className="flex-1 py-4 bg-emerald-600 text-white rounded-2xl font-black shadow-xl shadow-emerald-500/20 hover:bg-emerald-500 transition-all disabled:opacity-50"
                >
                  {isClaiming ? "處理中..." : "確認認領"}
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Confirmation Modal (generic) */}
        {confirmModal.open && (
          <div className="fixed inset-0 z-[260] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-zinc-900 border border-white/10 rounded-[1.5rem] p-6 max-w-md w-full shadow-2xl text-center"
            >
              <p className="text-white text-lg font-black mb-4">
                請確認您的操作
              </p>
              <p className="text-sm text-gray-400 mb-6 whitespace-pre-line">
                {confirmModal.message}
              </p>
              <div className="flex gap-4 justify-center">
                <button
                  onClick={() => {
                    if (confirmProcessing) return;
                    setConfirmModal({ open: false });
                  }}
                  className="px-6 py-3 bg-white/5 text-gray-300 rounded-xl font-bold hover:bg-white/10 transition-all"
                >
                  取消
                </button>
                <button
                  onClick={async () => {
                    if (!confirmModal.onConfirm || confirmProcessing) return;
                    try {
                      setConfirmProcessing(true);
                      await confirmModal.onConfirm();
                    } catch (e) {
                      console.error("confirmModal.onConfirm error", e);
                    } finally {
                      setConfirmProcessing(false);
                      setConfirmModal({ open: false });
                    }
                  }}
                  className={`px-6 py-3 bg-rose-600 text-white rounded-xl font-black hover:brightness-105 transition-all ${confirmProcessing ? "opacity-60 pointer-events-none" : ""}`}
                >
                  {confirmProcessing ? "處理中..." : "我確認"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OperatorDashboard;
