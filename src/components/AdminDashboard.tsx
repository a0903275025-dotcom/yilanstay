import React, { useState, useEffect, useMemo } from "react";
import {
  collection,
  query,
  onSnapshot,
  updateDoc,
  doc,
  addDoc,
  serverTimestamp,
  deleteDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import { BAndB, UserProfile, Category, Vendor, Announcement } from "../types";
import { YILAN_DISTRICTS } from "../constants";
import {
  Users,
  Bell,
  Settings2,
  CheckCircle2,
  Database,
  ShieldAlert,
  LayoutDashboard,
  Megaphone,
  LogOut,
  ToggleLeft,
  ToggleRight,
  Filter,
  ChevronRight,
  Plus,
  Trash2,
  Image as ImageIcon,
  Video,
  Package,
  Info,
  Activity,
  Search,
  LineChart,
  Zap,
  Map as MapIcon,
  Globe,
  Sparkles,
  Star,
} from "lucide-react";
import { useAppContext } from "../context/AppContext";
import AdminMessageCenter from "./AdminMessageCenter";
import FullMap from "./FullMap";
import { LarkSyncService } from "../services/LarkSyncService";

interface AdminDashboardProps {
  listings: BAndB[];
  categories: Category[];
  profile: UserProfile;
}

type AdminTab =
  | "overview"
  | "map"
  | "vendors"
  | "database"
  | "matrix"
  | "messages"
  | "patrol"
  | "energy"
  | "intelligence"
  | "announcements"
  | "marquee"
  | "bookings"
  | "revenue"
  | "elite"
  | "lark"
  | "settings";

const AdminDashboard = ({
  listings,
  categories,
  profile,
}: AdminDashboardProps) => {
  const { vendors, updateVendor, handleLogout } = useAppContext();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [legalListings, setLegalListings] = useState<BAndB[]>([]);
  const [illegalListings, setIllegalListings] = useState<BAndB[]>([]);
  const [districtFilter, setDistrictFilter] = useState<string>("全部");
  const [dbTab, setDbTab] = useState<"legal" | "illegal">("legal");
  const [searchTerm, setSearchTerm] = useState("");
  const [allBookings, setAllBookings] = useState<any[]>([]);
  const [platformSettings, setPlatformSettings] = useState<any>(null);
  const [syncStatus, setSyncStatus] = useState<
    "idle" | "syncing" | "success" | "error"
  >("idle");
  const [syncMessage, setSyncMessage] = useState("");

  // 12 行政區數據統計
  const districtStats = useMemo(() => {
    return YILAN_DISTRICTS.map((d) => {
      const inDistrict = listings.filter((l) => l.region === d);
      const claimed = inDistrict.filter((l) => l.isClaimed);
      return {
        name: d,
        total: inDistrict.length,
        claimed: claimed.length,
        percent:
          inDistrict.length > 0
            ? Math.round((claimed.length / inDistrict.length) * 100)
            : 0,
      };
    });
  }, [listings]);

  useEffect(() => {
    const q = query(collection(db, "announcements"));
    return onSnapshot(q, (s) =>
      setAnnouncements(
        s.docs.map((d) => ({ id: d.id, ...d.data() }) as Announcement),
      ),
    );
  }, []);

  useEffect(() => {
    const q = query(collection(db, "users"));
    return onSnapshot(q, (s) =>
      setUsers(s.docs.map((d) => ({ uid: d.id, ...d.data() }) as UserProfile)),
    );
  }, []);

  useEffect(() => {
    const q = query(collection(db, "bookings"));
    return onSnapshot(q, (s) =>
      setAllBookings(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
    );
  }, []);

  useEffect(() => {
    const q = query(collection(db, "settings"));
    return onSnapshot(q, (s) => {
      if (s.docs.length > 0)
        setPlatformSettings({ id: s.docs[0].id, ...s.docs[0].data() });
    });
  }, []);

  useEffect(() => {
    setLegalListings(listings.filter((l) => l.isLegal));
    setIllegalListings(listings.filter((l) => !l.isLegal));
  }, [listings]);

  const searchResults = useMemo(() => {
    return listings.filter(
      (l) =>
        l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.id.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  }, [listings, searchTerm]);

  const activeVendors = vendors.filter((v) => v.isActive);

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
    const csvContent = [
      headers.join(","),
      ...allBookings.map((b) => {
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
          `"${b.paymentMethod || ""}"`,
        ].join(",");
      }),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `YilanStay_Data_${new Date().toISOString().split("T")[0]}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleToggleWeight = async (id: string, field: string, value: any) => {
    try {
      await updateDoc(doc(db, "listings", id), { [field]: value });
    } catch (error) {
      console.error("Weight change error:", error);
    }
  };

  const handleLarkSync = async () => {
    setSyncStatus("syncing");
    setSyncMessage("正在從飛書 Bitable 同步數據...");
    try {
      const result = await LarkSyncService.syncLarkToFirestore();
      setSyncStatus("success");
      setSyncMessage(`飛書數據同步完成！成功對齊 ${result.count} 筆紀錄。`);
      setTimeout(() => setSyncStatus("idle"), 3000);
    } catch (error) {
      setSyncStatus("error");
      setSyncMessage("同步失敗，請檢查 Lark API 設定或網路連線。");
    }
  };

  const navItems = [
    { key: "overview", label: "數據概覽", icon: <LayoutDashboard size={18} /> },
    {
      key: "database",
      label: "名單資料庫",
      icon: <Database size={18} />,
      count: listings.length,
    },
    {
      key: "bookings",
      label: "全境訂單",
      icon: <Package size={18} />,
      count: allBookings.length,
    },
    { key: "revenue", label: "營收總務", icon: <LineChart size={18} /> },
    { key: "matrix", label: "12區矩陣", icon: <Zap size={18} /> },
    { key: "elite", label: "Elite Ten 精選", icon: <Star size={18} /> },
    { key: "marquee", label: "跑馬燈管理", icon: <Megaphone size={18} /> },
    {
      key: "vendors",
      label: "業者席位",
      icon: <CheckCircle2 size={18} />,
      count: activeVendors.length,
    },
    { key: "messages", label: "訊息中心", icon: <Bell size={18} /> },
    { key: "patrol", label: "AI 巡邏", icon: <ShieldAlert size={18} /> },
    { key: "map", label: "能源地圖", icon: <MapIcon size={18} /> },
    { key: "energy", label: "能量監控", icon: <Activity size={18} /> },
    { key: "settings", label: "對接與設定", icon: <Settings2 size={18} /> },
  ];

  const filteredLegal = legalListings.filter(
    (l) =>
      (districtFilter === "全部" || l.region === districtFilter) &&
      (searchTerm === "" ||
        l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.contactPhone?.includes(searchTerm)),
  );

  const filteredIllegal = illegalListings.filter(
    (l) =>
      (districtFilter === "全部" || l.region === districtFilter) &&
      (searchTerm === "" ||
        l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.contactPhone?.includes(searchTerm)),
  );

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

      <div className="relative z-10 flex min-h-screen">
        {/* 側邊導覽 */}
        <aside className="w-64 shrink-0 bg-slate-950/80 backdrop-blur-2xl border-r border-white/10 min-h-screen sticky top-0 flex flex-col pt-24 z-50">
          <div className="px-6 mb-8">
            <p className="text-[10px] text-[#39FF14] font-black tracking-[0.3em] uppercase opacity-70">
              Power Center
            </p>
            <h2 className="text-lg font-black text-white mt-1">旗艦控制中心</h2>
            <p className="text-[10px] text-zinc-500 mt-1">{profile.email}</p>
          </div>
          <nav className="flex-1 px-3 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => setActiveTab(item.key as AdminTab)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-bold transition-all ${activeTab === item.key ? "bg-[#39FF14]/10 text-[#39FF14] border border-[#39FF14]/20 shadow-[0_0_15px_rgba(57,255,20,0.05)]" : "text-zinc-400 hover:text-white hover:bg-white/5"}`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  {item.label}
                </span>
                {item.count !== undefined && (
                  <span
                    className={`text-[9px] font-black px-2 py-0.5 rounded-full ${activeTab === item.key ? "bg-[#39FF14] text-black" : "bg-white/10 text-zinc-400"}`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="p-4 mt-auto border-t border-white/5">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-4 py-3 rounded-2xl text-sm font-bold text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
            >
              <LogOut size={16} /> 登出系統
            </button>
          </div>
        </aside>

        <main className="flex-1 pt-24 px-8 pb-20 overflow-x-hidden">
          {/* ── 數據概覽 (Overview) ── */}
          {activeTab === "overview" && (
            <div className="space-y-10 animate-in fade-in duration-500">
              <h3 className="text-3xl font-black tracking-tight">
                數據概覽 <span className="text-[#39FF14]">Dashboard</span>
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  {
                    label: "合法業者",
                    value: legalListings.length,
                    color: "text-[#39FF14]",
                  },
                  {
                    label: "未登記業者",
                    value: illegalListings.length,
                    color: "text-rose-400",
                  },
                  {
                    label: "席位啟動中",
                    value: activeVendors.length,
                    color: "text-blue-400",
                  },
                  {
                    label: "已認領業者",
                    value: listings.filter((l) => l.isClaimed).length,
                    color: "text-amber-400",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="bg-white/5 border border-white/10 rounded-[2rem] p-6 shadow-xl"
                  >
                    <p className="text-xs text-zinc-500 font-black uppercase tracking-wider mb-2">
                      {item.label}
                    </p>
                    <p className={`text-4xl font-black ${item.color}`}>
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* 12區開發率矩陣 */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white/5 border border-white/10 rounded-[2rem] p-8">
                  <h4 className="text-lg font-black mb-6 flex items-center gap-2 text-[#39FF14]">
                    <LineChart size={18} /> 全宜蘭開發矩陣進度
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                    {districtStats.map((d) => (
                      <div key={d.name} className="space-y-2">
                        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-zinc-400">
                          <span>{d.name}</span>
                          <span>{d.percent}%</span>
                        </div>
                        <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#39FF14] to-emerald-500"
                            style={{ width: `${d.percent}%` }}
                          />
                        </div>
                        <p className="text-[8px] text-zinc-600 font-bold">
                          {d.claimed} / {d.total} 業者已就緒
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white/5 border border-white/10 rounded-[2rem] p-8 flex flex-col justify-center text-center">
                  <div className="w-20 h-20 rounded-full bg-[#39FF14]/10 flex items-center justify-center mx-auto mb-4 border border-[#39FF14]/20">
                    <Activity size={32} className="text-[#39FF14]" />
                  </div>
                  <p className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-1">
                    總加盟成長率
                  </p>
                  <p className="text-5xl font-black text-white">
                    +
                    {Math.round(
                      (listings.filter((l) => l.isClaimed).length /
                        listings.length) *
                        100 || 0,
                    )}
                    %
                  </p>
                  <p className="text-[10px] text-[#39FF14] font-bold mt-2">
                    星空 2.0 旗艦指針
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ── 名單資料庫 (Database) ── */}
          {activeTab === "database" && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-3xl font-black tracking-tight">
                    名單資料庫{" "}
                    <span className="text-[#39FF14]">Data Matrix</span>
                  </h3>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleLarkSync}
                      disabled={syncStatus === "syncing"}
                      className={`flex items-center gap-2 px-6 py-3 border rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                        syncStatus === "syncing"
                          ? "bg-zinc-800 border-zinc-700 text-zinc-500"
                          : syncStatus === "success"
                            ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                            : "bg-white/5 border-white/10 text-[#39FF14] hover:bg-white/10 shadow-[0_0_15px_rgba(57,255,20,0.05)]"
                      }`}
                    >
                      <Zap
                        size={14}
                        className={
                          syncStatus === "syncing" ? "animate-spin" : ""
                        }
                      />
                      {syncStatus === "syncing"
                        ? "同步中..."
                        : syncStatus === "success"
                          ? "同步完成"
                          : "同步飛書數據"}
                    </button>
                    <button
                      onClick={handleExportToLark}
                      className="flex items-center gap-2 px-6 py-3 bg-white/5 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all text-blue-400"
                    >
                      <Globe size={14} /> 匯出當前數據
                    </button>
                    <button className="flex items-center gap-2 px-6 py-3 bg-[#39FF14] text-black rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-[#39FF14]/80 transition-all">
                      <Plus size={14} /> 新增業者名單
                    </button>
                  </div>
                </div>

                {/* 同步訊息提示 */}
                {syncStatus !== "idle" && (
                  <div
                    className={`p-4 rounded-2xl border flex items-center gap-3 animate-in slide-in-from-top-2 duration-300 ${
                      syncStatus === "syncing"
                        ? "bg-blue-500/10 border-blue-500/20 text-blue-400"
                        : syncStatus === "success"
                          ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                          : "bg-rose-500/10 border-rose-500/20 text-rose-400"
                    }`}
                  >
                    <Info size={18} />
                    <p className="text-sm font-bold">{syncMessage}</p>
                  </div>
                )}

                {/* 客製化按鈕與過濾區 (TOP AREA) */}
                <div className="bg-white/5 border border-white/10 rounded-[2rem] p-6 flex flex-wrap items-center gap-6 shadow-2xl">
                  {/* 搜尋框 */}
                  <div className="flex-1 relative min-w-[300px]">
                    <Search
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
                    />
                    <input
                      type="text"
                      placeholder="搜尋業者名稱、電話、Email..."
                      className="w-full bg-black/40 border border-white/10 rounded-xl pl-12 pr-6 py-3.5 text-sm font-bold focus:border-[#39FF14] outline-none transition-all placeholder:opacity-30"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>

                  {/* 行政區篩選 */}
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                      行政區
                    </span>
                    <select
                      value={districtFilter}
                      onChange={(e) => setDistrictFilter(e.target.value)}
                      className="bg-black/40 border border-white/10 rounded-xl px-4 py-3.5 text-sm font-bold focus:border-[#39FF14] outline-none"
                    >
                      <option value="全部">全部宜蘭</option>
                      {YILAN_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 法規狀態切換 */}
                  <div className="flex bg-black/40 p-1 rounded-xl border border-white/5">
                    <button
                      onClick={() => setDbTab("legal")}
                      className={`px-6 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${dbTab === "legal" ? "bg-[#39FF14] text-black" : "text-zinc-500 hover:text-white"}`}
                    >
                      合法業者
                    </button>
                    <button
                      onClick={() => setDbTab("illegal")}
                      className={`px-6 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${dbTab === "illegal" ? "bg-rose-600 text-white" : "text-zinc-500 hover:text-white"}`}
                    >
                      未登記業者
                    </button>
                  </div>
                </div>
              </div>

              {/* 數據表格區 (BOTTOM AREA) */}
              <div className="bg-white/5 border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl backdrop-blur-md">
                <table className="w-full text-left">
                  <thead className="bg-white/5 border-b border-white/10">
                    <tr>
                      <th className="px-6 py-5 text-[10px] font-black text-zinc-500 uppercase">
                        民宿名稱
                      </th>
                      <th className="px-6 py-5 text-[10px] font-black text-zinc-500 uppercase">
                        鄉鎮地區
                      </th>
                      <th className="px-6 py-5 text-[10px] font-black text-zinc-500 uppercase">
                        聯絡方式
                      </th>
                      <th className="px-6 py-5 text-[10px] font-black text-zinc-500 uppercase">
                        認領狀態
                      </th>
                      <th className="px-6 py-5 text-[10px] font-black text-zinc-500 uppercase">
                        來源
                      </th>
                      <th className="px-6 py-5 text-[10px] font-black text-zinc-500 uppercase">
                        操作
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {(dbTab === "legal" ? filteredLegal : filteredIllegal).map(
                      (l, idx) => (
                        <tr
                          key={l.id}
                          className="hover:bg-white/5 transition-colors group"
                        >
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-3">
                              <span className="text-xs text-zinc-700 font-mono">
                                {idx + 1}
                              </span>
                              <p className="text-sm font-black text-white group-hover:text-[#39FF14] transition-colors">
                                {l.name}
                              </p>
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            <span className="text-xs font-bold text-zinc-400 flex items-center gap-1.5">
                              <MapIcon size={12} className="text-[#39FF14]" />{" "}
                              {l.region}
                            </span>
                          </td>
                          <td className="px-6 py-5">
                            <div className="space-y-1">
                              <p className="text-xs font-bold text-white">
                                {l.contactPhone || "無電話"}
                              </p>
                              <p className="text-[10px] text-zinc-500 font-mono">
                                {l.ownerEmail?.replace(/,/g, "") ||
                                  l.contactEmail ||
                                  "無 Email"}
                              </p>
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            {l.isClaimed ? (
                              <span className="bg-emerald-500/20 text-emerald-400 text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest border border-emerald-500/20">
                                已認領
                              </span>
                            ) : (
                              <span className="bg-zinc-800 text-zinc-500 text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest">
                                未認領
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-5">
                            <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">
                              {l.source || "手動匯入"}
                            </span>
                          </td>
                          <td className="px-6 py-5">
                            <button className="p-2 bg-white/5 border border-white/5 rounded-lg hover:border-[#39FF14]/50 hover:text-[#39FF14] transition-all">
                              <Settings2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
                {(dbTab === "legal" ? filteredLegal : filteredIllegal)
                  .length === 0 && (
                  <div className="py-24 text-center opacity-20">
                    <Database size={64} className="mx-auto mb-4" />
                    <p className="text-xl font-black uppercase tracking-[0.5em]">
                      資料庫查無匹配數據
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── 全境訂單 (Global Bookings) ── */}
          {activeTab === "bookings" && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-3xl font-black tracking-tight">
                    全境訂單總覽{" "}
                    <span className="text-blue-400">Tactical Control</span>
                  </h3>
                  <button
                    onClick={handleExportToLark}
                    className="flex items-center gap-2 px-6 py-3 bg-white/5 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all text-blue-400 shadow-xl"
                  >
                    <Package size={14} /> 導出歷史訂單 (CSV)
                  </button>
                </div>

                {/* 訂單篩選按鈕區 (TOP AREA) */}
                <div className="bg-white/5 border border-white/10 rounded-[2rem] p-6 flex items-center gap-6 shadow-2xl">
                  <div className="flex-1 relative">
                    <Search
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
                    />
                    <input
                      type="text"
                      placeholder="搜尋訂單編號、民宿名稱、旅客資訊..."
                      className="w-full bg-black/40 border border-white/10 rounded-xl pl-12 pr-6 py-3.5 text-sm font-bold focus:border-blue-400 outline-none transition-all"
                    />
                  </div>
                  <div className="flex bg-black/40 p-1 rounded-xl border border-white/5">
                    {["全部", "已確認", "待處理", "已取消"].map((status) => (
                      <button
                        key={status}
                        className={`px-5 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${status === "全部" ? "bg-blue-600 text-white" : "text-zinc-500 hover:text-white"}`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl">
                <table className="w-full text-left">
                  <thead className="bg-white/5 border-b border-white/10">
                    <tr>
                      <th className="px-6 py-5 text-[10px] font-black text-zinc-500 uppercase">
                        民宿 / 房型
                      </th>
                      <th className="px-6 py-5 text-[10px] font-black text-zinc-500 uppercase">
                        旅客資訊
                      </th>
                      <th className="px-6 py-5 text-[10px] font-black text-zinc-500 uppercase">
                        日期 / 天數
                      </th>
                      <th className="px-6 py-5 text-[10px] font-black text-zinc-500 uppercase">
                        總額 / 佣金
                      </th>
                      <th className="px-6 py-5 text-[10px] font-black text-zinc-500 uppercase">
                        狀態
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {allBookings.map((b) => {
                      const bnb = listings.find((l) => l.id === b.bAndBId);
                      return (
                        <tr
                          key={b.id}
                          className="hover:bg-white/5 transition-colors"
                        >
                          <td className="px-6 py-5">
                            <p className="text-sm font-bold text-white">
                              {bnb?.name || "未知民宿"}
                            </p>
                            <p className="text-[10px] text-zinc-500 font-mono">
                              {b.roomType}
                            </p>
                          </td>
                          <td className="px-6 py-5">
                            <p className="text-sm font-bold">
                              {b.userName || b.userEmail}
                            </p>
                            <p className="text-[10px] text-zinc-500 font-mono">
                              {b.userPhone}
                            </p>
                          </td>
                          <td className="px-6 py-5">
                            <p className="text-sm font-black text-blue-400">
                              {b.checkInDate}
                            </p>
                            <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">
                              至 {b.checkOutDate}
                            </p>
                          </td>
                          <td className="px-6 py-5">
                            <p className="text-sm font-black text-white">
                              NT$ {b.totalAmount?.toLocaleString()}
                            </p>
                            <p className="text-[10px] text-emerald-400 font-black">
                              PROFIT: NT$ {b.commissionAmount?.toLocaleString()}
                            </p>
                          </td>
                          <td className="px-6 py-5">
                            <span
                              className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${
                                b.status === "confirmed"
                                  ? "bg-emerald-500/20 text-emerald-500 border border-emerald-500/20"
                                  : b.status === "pending"
                                    ? "bg-amber-500/20 text-amber-500 border border-amber-500/20"
                                    : "bg-red-500/20 text-red-500 border border-red-500/20"
                              }`}
                            >
                              {b.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {allBookings.length === 0 && (
                  <div className="py-24 text-center opacity-20">
                    <Package size={64} className="mx-auto mb-4" />
                    <p className="text-xl font-black uppercase tracking-[0.5em]">
                      暫無全境訂單數據
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── 營收總務 (Revenue Analytics) ── */}
          {activeTab === "revenue" && (
            <div className="space-y-10 animate-in fade-in duration-500">
              <div className="flex items-center justify-between">
                <h3 className="text-3xl font-black tracking-tight">
                  營收總務 <span className="text-[#39FF14]">Finance Hub</span>
                </h3>
                <div className="flex items-center gap-3">
                  <button className="flex items-center gap-2 px-6 py-3 bg-white/5 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all text-amber-500 shadow-xl">
                    <LineChart size={14} /> 產出財務報告 (PDF)
                  </button>
                  <button
                    onClick={handleExportToLark}
                    className="flex items-center gap-2 px-6 py-3 bg-white/5 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all text-blue-400 shadow-xl"
                  >
                    <Globe size={14} /> 導出至多維表格
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-8 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[#39FF14] opacity-[0.03] rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform" />
                  <p className="text-[10px] text-zinc-500 font-black uppercase tracking-widest mb-2">
                    平台總累積營收
                  </p>
                  <p className="text-4xl font-black text-[#39FF14]">
                    NT${" "}
                    {allBookings
                      .reduce((sum, b) => sum + (b.totalAmount || 0), 0)
                      .toLocaleString()}
                  </p>
                  <p className="text-[9px] text-[#39FF14]/50 font-black mt-4 uppercase tracking-[0.2em]">
                    Gross Revenue Matrix
                  </p>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-8 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-blue-400 opacity-[0.03] rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform" />
                  <p className="text-[10px] text-zinc-500 font-black uppercase tracking-widest mb-2">
                    平台累積純利 (佣金)
                  </p>
                  <p className="text-4xl font-black text-blue-400">
                    NT${" "}
                    {allBookings
                      .reduce((sum, b) => sum + (b.commissionAmount || 0), 0)
                      .toLocaleString()}
                  </p>
                  <p className="text-[9px] text-blue-400/50 font-black mt-4 uppercase tracking-[0.2em]">
                    Net Profit Recall
                  </p>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-8 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500 opacity-[0.03] rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform" />
                  <p className="text-[10px] text-zinc-500 font-black uppercase tracking-widest mb-2">
                    平均客單價 (AOV)
                  </p>
                  <p className="text-4xl font-black text-amber-500">
                    NT${" "}
                    {allBookings.length > 0
                      ? (
                          allBookings.reduce(
                            (sum, b) => sum + (b.totalAmount || 0),
                            0,
                          ) / allBookings.length
                        ).toLocaleString(undefined, {
                          maximumFractionDigits: 0,
                        })
                      : 0}
                  </p>
                  <p className="text-[9px] text-amber-500/50 font-black mt-4 uppercase tracking-[0.2em]">
                    Average Order Value
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ── 對接與設定 (Lark & Config) ── */}
          {activeTab === "settings" && (
            <div className="space-y-10 animate-in fade-in duration-500">
              <h3 className="text-3xl font-black tracking-tight">
                對接與設定 <span className="text-[#39FF14]">Power Control</span>
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-8 space-y-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Sparkles className="text-blue-400" size={24} />
                    <h4 className="text-xl font-black">飛書 (Lark) 對接設定</h4>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2 block">
                        機器人 Webhook 地址
                      </label>
                      <input
                        type="text"
                        value={platformSettings?.larkWebhookUrl || ""}
                        onChange={async (e) => {
                          const newUrl = e.target.value;
                          setPlatformSettings({
                            ...platformSettings,
                            larkWebhookUrl: newUrl,
                          });
                          if (platformSettings?.id) {
                            await updateDoc(
                              doc(db, "settings", platformSettings.id),
                              { larkWebhookUrl: newUrl },
                            );
                          }
                        }}
                        className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm font-mono text-blue-300 focus:border-[#39FF14] outline-none transition-all"
                        placeholder="https://open.feishu.cn/open-apis/bot/v2/hook/..."
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2 block">
                        安全校驗 Secret (選填)
                      </label>
                      <input
                        type="password"
                        value={platformSettings?.larkSecret || ""}
                        onChange={async (e) => {
                          const newSecret = e.target.value;
                          setPlatformSettings({
                            ...platformSettings,
                            larkSecret: newSecret,
                          });
                          if (platformSettings?.id) {
                            await updateDoc(
                              doc(db, "settings", platformSettings.id),
                              { larkSecret: newSecret },
                            );
                          }
                        }}
                        className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-[#39FF14] outline-none transition-all"
                      />
                    </div>
                    <div className="flex items-center gap-2 text-emerald-400 text-[10px] font-black uppercase tracking-widest animate-pulse">
                      <Zap size={14} /> 雲端即時同步中... (Real-time Sync
                      Active)
                    </div>
                  </div>
                </div>

                <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-8 space-y-6">
                  <div className="flex items-center gap-2 mb-4">
                    <ShieldAlert className="text-amber-500" size={24} />
                    <h4 className="text-xl font-black">全域營運參數</h4>
                  </div>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2 block">
                          合法業者抽成 (%)
                        </label>
                        <input
                          type="number"
                          value={platformSettings?.legalCommissionRate || 10}
                          className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2 block">
                          非合法業者抽成 (%)
                        </label>
                        <input
                          type="number"
                          value={platformSettings?.nonLegalCommissionRate || 15}
                          className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm font-bold text-red-400"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                      <div>
                        <p className="text-sm font-bold">全平台維護模式</p>
                        <p className="text-[10px] text-zinc-500 font-bold uppercase">
                          下線所有搜尋功能進行維護
                        </p>
                      </div>
                      <div className="w-12 h-6 bg-zinc-800 rounded-full relative">
                        <div className="absolute left-1 top-1 w-4 h-4 bg-zinc-600 rounded-full" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── AI 巡邏日報 ── */}
          {activeTab === "patrol" && (
            <div className="space-y-6 animate-in fade-in duration-500">
              <h3 className="text-3xl font-black tracking-tight">
                AI 巡邏日報 <span className="text-red-500">Live Evidence</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {listings
                  .filter((l) => l.patrolHistory && l.patrolHistory.length > 0)
                  .map((l) =>
                    l.patrolHistory?.map((ev: any) => (
                      <div
                        key={ev.id}
                        className="bg-white/5 border border-red-500/20 rounded-[2rem] overflow-hidden group hover:border-red-500/50 transition-all"
                      >
                        <div className="relative aspect-video bg-black flex items-center justify-center p-2">
                          <img
                            src={ev.screenshotUrl}
                            className="w-full h-full object-contain rounded-lg opacity-60 group-hover:opacity-100 transition-opacity"
                            alt="Evidence"
                          />
                          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/60">
                            <button
                              onClick={() =>
                                alert(
                                  `比價細節：\n本站：$${ev.platformPrice}\n${ev.externalPlatform}：$${ev.externalPrice}`,
                                )
                              }
                              className="px-4 py-2 bg-red-600 text-white text-[10px] font-black rounded-full uppercase tracking-widest"
                            >
                              查看證據對比
                            </button>
                          </div>
                        </div>
                        <div className="p-5 space-y-2">
                          <div className="flex justify-between items-center">
                            <p className="text-xs font-black text-white">
                              {l.name}
                            </p>
                            <span className="text-[8px] bg-red-500/20 text-red-500 px-2 py-0.5 rounded-full font-black uppercase">
                              Low Price Alert
                            </span>
                          </div>
                          <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                            {ev.externalPlatform} · {ev.timestamp}
                          </p>
                          <p className="text-[9px] text-[#39FF14] font-mono truncate opacity-60 italic">
                            {ev.watermarkText}
                          </p>
                        </div>
                      </div>
                    )),
                  )}
                {listings.every((l) => !l.patrolHistory?.length) && (
                  <div className="col-span-full py-20 text-center opacity-20">
                    <ShieldAlert size={60} className="mx-auto mb-4" />
                    <p className="text-lg font-black uppercase tracking-[0.3em]">
                      目前無違規存證紀錄
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── 訊息中心 ── */}
          {activeTab === "messages" && (
            <div className="space-y-6 animate-in fade-in duration-500 font-['Inter',_sans-serif]">
              <h3 className="text-3xl font-black tracking-tight">
                訊息中心 <span className="text-[#39FF14]">Message Hub</span>
              </h3>
              <AdminMessageCenter adminProfile={profile} />
            </div>
          )}

          {/* ── 全境能源地圖 ── */}
          {activeTab === "map" && (
            <div className="h-[calc(100vh-200px)] space-y-6 animate-in fade-in duration-500">
              <h3 className="text-3xl font-black tracking-tight">
                全境能源地圖{" "}
                <span className="text-[#39FF14]">Yilan Live Matrix</span>
              </h3>
              <div className="w-full h-full rounded-[2.5rem] overflow-hidden border border-white/10">
                <FullMap listings={listings} />
              </div>
            </div>
          )}

          {/* ── API 能量監控 ── */}
          {activeTab === "energy" && (
            <div className="space-y-10 animate-in fade-in duration-500">
              <h3 className="text-3xl font-black tracking-tight">
                API 能量監控 <span className="text-[#39FF14]">Core Power</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white/5 border border-white/10 rounded-[2rem] p-8">
                  <p className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-2">
                    Google Maps 狀態
                  </p>
                  <p className="text-2xl font-black text-[#39FF14]">
                    ACTIVE{" "}
                    <span className="text-xs opacity-50 ml-2">網域鎖定中</span>
                  </p>
                  <div className="mt-4 h-1 w-full bg-[#39FF14]/10 rounded-full overflow-hidden">
                    <div className="h-full bg-[#39FF14] w-[85%]" />
                  </div>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-[2rem] p-8">
                  <p className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-2">
                    OpenAI 大腦穩定性
                  </p>
                  <p className="text-2xl font-black text-blue-400">
                    STABLE{" "}
                    <span className="text-xs opacity-50 ml-2">GPT-4 Turbo</span>
                  </p>
                  <p className="text-[10px] text-zinc-600 font-bold mt-2">
                    今日累計處理: 28 批次 (840 筆)
                  </p>
                </div>
                <div className="bg-white/5 border border-red-500/20 rounded-[2rem] p-8 relative overflow-hidden">
                  <div className="absolute top-4 right-4 w-3 h-3 rounded-full bg-[#39FF14] animate-ping" />
                  <p className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-2">
                    安全防護盜刷監控
                  </p>
                  <p className="text-2xl font-black text-white">SAFE</p>
                  <p className="text-[10px] text-zinc-600 font-bold mt-2">
                    目前無異常調用紀錄
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ── 全境攔截情報 ── */}
          {activeTab === "intelligence" && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-3xl font-black tracking-tight">
                    全境攔截情報{" "}
                    <span className="text-amber-400">Shadow Intel</span>
                  </h3>
                  <p className="text-zinc-500 text-sm mt-1">
                    AI 偵測疑似非法無證民宿 (黑戶清單)
                  </p>
                </div>
                <button className="px-6 py-3 rounded-xl bg-amber-500 text-black text-xs font-black hover:bg-amber-400 transition-all shadow-xl shadow-amber-500/20">
                  啟動批次攔截任務 (30筆/批)
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="bg-white/5 border border-white/10 rounded-3xl p-6 hover:border-amber-500/30 transition-all flex gap-4"
                  >
                    <div className="w-16 h-16 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-400 font-black">
                      AI
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-black text-white">
                          疑似非法案例 #{i}
                        </p>
                        <span className="text-[8px] px-2 py-0.5 rounded bg-red-500/20 text-red-500 font-black">
                          極高風險
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-2 line-clamp-2">
                        「私下加LINE聯繫... 避開平台匯款...
                        未標註宜蘭縣民宿字號...」
                      </p>
                      <p className="text-[9px] text-zinc-600 mt-2 font-black uppercase tracking-widest">
                        來源: 外部平台攔截
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── 12區數據矩陣 (全宜蘭視圖) ── */}
          {activeTab === "matrix" && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-3xl font-black tracking-tight">
                    全宜蘭數據矩陣{" "}
                    <span className="text-[#39FF14]">12 Matrix</span>
                  </h3>
                  <p className="text-zinc-500 text-sm mt-1">
                    跨行政區聯絡組分類與即時開發戰報
                  </p>
                </div>
                <div className="relative group">
                  <Search
                    size={16}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-[#39FF14] transition-all"
                  />
                  <input
                    type="text"
                    placeholder="跨區搜尋業者名稱..."
                    className="bg-black/40 border border-white/10 rounded-2xl pl-11 pr-5 py-3 text-sm focus:border-[#39FF14] outline-none w-64 transition-all"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>

              {searchTerm && searchResults.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {searchResults.map((l) => (
                    <div
                      key={l.id}
                      className="bg-[#39FF14]/5 border border-[#39FF14]/20 rounded-2xl p-5 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-black text-white">
                          {l.name}
                        </p>
                        <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest">
                          {l.region} ·{" "}
                          {l.contactPhone
                            ? "電話組"
                            : l.ownerEmail?.includes("@")
                              ? "Email組"
                              : "無歸類"}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setActiveTab("database");
                          setDistrictFilter(l.region ?? "全部");
                        }}
                        className="text-[#39FF14] hover:scale-110 transition-transform"
                      >
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : searchTerm ? (
                <div className="text-center py-20 opacity-30 animate-pulse">
                  <Search size={40} className="mx-auto mb-3" />
                  <p className="font-black">找不該業者</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {districtStats.map((d) => {
                    const items = listings.filter((l) => l.region === d.name);
                    const lineGroup = items.filter(
                      (l) =>
                        l.ownerEmail?.includes("line") ||
                        l.source?.includes("LINE"),
                    );
                    const emailGroup = items.filter(
                      (l) =>
                        l.ownerEmail?.includes("@") &&
                        !l.ownerEmail?.includes("line"),
                    );
                    const phoneGroup = items.filter((l) => l.contactPhone);

                    return (
                      <div
                        key={d.name}
                        className="bg-white/5 border border-white/10 rounded-[2rem] p-6 hover:border-[#39FF14]/30 transition-all group shadow-xl"
                      >
                        <div className="flex items-center justify-between mb-6">
                          <h4 className="text-lg font-black">{d.name}</h4>
                          <span className="text-[10px] font-black text-[#39FF14] bg-[#39FF14]/10 px-2 py-0.5 rounded-full">
                            {d.percent}%
                          </span>
                        </div>
                        <div className="space-y-4">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
                              LINE 組
                            </span>
                            <span className="text-xs font-black text-blue-400">
                              {lineGroup.length}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
                              Email 組
                            </span>
                            <span className="text-xs font-black text-emerald-400">
                              {emailGroup.length}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
                              電話組
                            </span>
                            <span className="text-xs font-black text-amber-400">
                              {phoneGroup.length}
                            </span>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setActiveTab("database");
                            setDistrictFilter(d.name ?? "全部");
                          }}
                          className="w-full mt-6 py-3 rounded-xl bg-white/5 border border-white/10 text-[9px] font-black uppercase tracking-widest hover:bg-[#39FF14] hover:text-black transition-all"
                        >
                          進入行政區庫
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── 精選內容 (Elite Ten) ── */}
          {activeTab === "elite" && (
            <div className="space-y-10 animate-in fade-in duration-500">
              <h3 className="text-3xl font-black tracking-tight">
                Elite Ten 精選{" "}
                <span className="text-amber-400">Top Priority</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {listings
                  .sort((a, b) => (b.weight || 0) - (a.weight || 0))
                  .slice(0, 10)
                  .map((l, i) => (
                    <div
                      key={l.id}
                      className="bg-white/5 border border-amber-500/10 rounded-[2.5rem] p-8 flex items-center gap-6 relative shadow-2xl"
                    >
                      <span className="absolute top-4 left-6 text-4xl font-black text-amber-500/20 italic">
                        #{i + 1}
                      </span>
                      <div className="w-20 h-20 bg-black/40 rounded-3xl flex-shrink-0 animate-pulse" />
                      <div>
                        <p className="text-lg font-black text-white">
                          {l.name}
                        </p>
                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mt-1">
                          {l.region} · WEIGHT: {l.weight || 0}
                        </p>
                        <div className="flex gap-2 mt-4">
                          <button
                            onClick={() =>
                              handleToggleWeight(
                                l.id,
                                "weight",
                                (l.weight || 0) + 1,
                              )
                            }
                            className="p-1.5 bg-amber-500/10 text-amber-500 rounded-lg"
                          >
                            <Plus size={14} />
                          </button>
                          <button
                            onClick={() =>
                              handleToggleWeight(
                                l.id,
                                "weight",
                                Math.max(0, (l.weight || 0) - 1),
                              )
                            }
                            className="p-1.5 bg-zinc-800 text-zinc-500 rounded-lg"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;
