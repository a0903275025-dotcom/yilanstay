import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Calendar,
  LayoutList,
  MapPin,
  Mic,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppContext } from "../context/AppContext";
import Navbar from "../components/Navbar";
import RoomCategorySections from "../components/RoomCategorySections";
import VendorClaimBox from "../components/VendorClaimBox";
import { BAndB } from "../types";

const SHOW_VENDOR_CLAIM = true;

const DEFAULT_MARQUEE =
  "全境連線中... 影子管家已就緒 ⚡ 誠信媒介．安心訂房 ⚡ 宜蘭最大合法民宿媒介平台 ⚡ 官方認證優質服務 ⚡ 影子管家 24H 全天候守護 ⚡ 深度體驗蘭陽美景 ⚡ 每一間房源均經過人工審核 ⚡ 宜蘭旅遊首選 YilanStay ⚡";

const regions = [
  "宜蘭市",
  "羅東鎮",
  "礁溪鄉",
  "冬山鄉",
  "五結鄉",
  "蘇澳鎮",
  "員山鄉",
  "壯圍鄉",
  "頭城鎮",
  "三星鄉",
  "大同鄉",
  "南澳鄉",
];

const categories = ["所有民宿", "兩人房", "四人房", "包棟民宿", "特色民宿"];

const createDemoListing = (
  id: string,
  name: string,
  category: string,
  price: number,
  imageUrl: string,
  description: string,
): BAndB => ({
  id,
  name,
  description,
  address: "宜蘭縣精選區域",
  region: "宜蘭",
  category,
  type: category,
  price,
  weekdayPrice: price,
  weekendPrice: Math.floor(price * 1.3),
  isLegal: true,
  imageUrl,
  ownerEmail: "",
  commissionRate: 10,
  contactPhone: "",
  isClaimed: true,
  isMarquee: true,
  priority: 999,
  totalRooms: 1,
  maxPeople: category === "包棟民宿" ? 12 : category === "四人房" ? 4 : 2,
  roomTypes: [category],
  categories: [category],
});

const demoListings: BAndB[] = [
  createDemoListing(
    "bnb_001",
    "YilanStay 示範旅宿 (雙人)",
    "兩人房",
    3800,
    "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&q=80&w=1200",
    "宜蘭旗艦首選，絕美示範景觀。",
  ),
  createDemoListing(
    "bnb_002",
    "YilanStay 示範旅宿 (四人)",
    "四人房",
    2800,
    "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&q=80&w=1200",
    "精品美學設計，為您展示四人房版型。",
  ),
  createDemoListing(
    "bnb_003",
    "YilanStay 示範旅宿 (包棟)",
    "包棟民宿",
    4500,
    "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&q=80&w=1200",
    "平台專屬包棟展示，體驗絕佳版面設計。",
  ),
  createDemoListing(
    "bnb_004",
    "YilanStay 示範旅宿 (特色)",
    "特色民宿",
    2500,
    "https://picsum.photos/seed/jiaoxi2/1200/800",
    "特色風格展示，版面排版效果一覽無遺。",
  ),
];

const Home: React.FC = () => {
  const { bandbs, platformSettings, trackEvent, user } = useAppContext();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("宜蘭全境");
  const [selectedCategory, setSelectedCategory] = useState("所有民宿");
  const [guestCount, setGuestCount] = useState(2);
  const [activePanel, setActivePanel] = useState<"location" | "date" | "category" | null>(null);
  const [checkInDate, setCheckInDate] = useState("");
  const [checkOutDate, setCheckOutDate] = useState("");
  const [selectedListing, setSelectedListing] = useState<BAndB | null>(null);
  const [modalCheckIn, setModalCheckIn] = useState("");
  const [modalCheckOut, setModalCheckOut] = useState("");
  const [showPaymentInfo, setShowPaymentInfo] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const textMarquee = platformSettings.announcement || DEFAULT_MARQUEE;

  const marqueeListings = useMemo(() => {
    let source = Array.isArray(bandbs)
      ? bandbs
          .filter((item) => (item.isMarquee || (item.isClaimed && item.isLegal)) && !item.isSuspended)
          .sort((a, b) => Number(Boolean(b.isMarquee)) - Number(Boolean(a.isMarquee)))
      : [];

    if (source.length === 0) source = demoListings;

    while (source.length < 12) source = [...source, ...source];

    return source.slice(0, 12);
  }, [bandbs]);

  const filteredListings = useMemo(() => {
    const source = Array.isArray(bandbs) && bandbs.length > 0 ? bandbs : demoListings;

    return source
      .filter((item) => item.isLegal)
      .filter((item) => {
        if (selectedLocation === "宜蘭全境") return true;
        return item.region === selectedLocation;
      })
      .filter((item) => {
        if (selectedCategory === "所有民宿") return true;
        return (
          item.category === selectedCategory ||
          item.type === selectedCategory ||
          Boolean(item.categories?.includes(selectedCategory))
        );
      })
      .filter((item) => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        return item.name.toLowerCase().includes(q) || item.address.toLowerCase().includes(q);
      });
  }, [bandbs, selectedLocation, selectedCategory, searchQuery]);

  const bookingNights = useMemo(() => {
    if (!modalCheckIn || !modalCheckOut) return 1;
    const start = new Date(modalCheckIn).getTime();
    const end = new Date(modalCheckOut).getTime();
    if (end <= start) return 1;
    return Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  }, [modalCheckIn, modalCheckOut]);

  const openListing = (listing: BAndB) => {
    setSelectedListing(listing);
    setShowPaymentInfo(false);
    setModalCheckIn(checkInDate);
    setModalCheckOut(checkOutDate);
    trackEvent("listing_open", { id: listing.id, name: listing.name });
  };

  const handleSearch = () => {
    setHasSearched(true);
    setActivePanel(null);
    trackEvent("ai_search_click", {
      query: searchQuery,
      location: selectedLocation,
      category: selectedCategory,
      guests: guestCount,
    });
  };

  return (
    <div className="min-h-screen bg-[#020617] text-white font-sans selection:bg-cyan-500/30 overflow-x-hidden">
      <Navbar />

      <section className="relative min-h-[85vh] flex flex-col items-center justify-start pt-10 md:pt-12 px-4 border-t-2 border-cyan-400 shadow-[0_-2px_20px_rgba(34,211,238,0.35)]">
        <div className="absolute inset-0 z-0 overflow-hidden">
          <div className="w-full h-full bg-[radial-gradient(circle_at_50%_20%,rgba(34,211,238,0.20),transparent_35%),linear-gradient(180deg,#020617_0%,#07111f_42%,#020617_100%)]" />
          <div className="absolute inset-0 bg-slate-950/20" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#020617]/50 via-transparent to-[#020617]" />
        </div>

        <div className="relative z-20 w-full flex flex-col items-center mt-4 mb-4">
          <div className="w-screen max-w-[100vw] overflow-hidden relative group mb-8 flex flex-col items-center">
            <motion.div
              className="flex gap-5 px-4"
              animate={{ x: [0, -316 * 12] }}
              transition={{ x: { repeat: Infinity, duration: 45, ease: "linear" } }}
              style={{ width: "max-content" }}
            >
              {[...marqueeListings, ...marqueeListings].map((item, index) => (
                <div
                  key={`${item.id}-${index}`}
                  onClick={() => openListing(item)}
                  className="shrink-0 w-[300px] h-[300px] bg-black border border-white/10 rounded-3xl overflow-hidden relative cursor-pointer hover:border-cyan-400 hover:shadow-[0_0_30px_rgba(34,211,238,0.2)] transition-all shadow-2xl group/card"
                >
                  <img
                    src={item.imageUrl || "https://images.unsplash.com/photo-1566073771259-6a8506099945"}
                    alt={item.name}
                    className="absolute inset-0 w-full h-full object-cover opacity-85 group-hover/card:opacity-100 group-hover/card:scale-110 transition-all duration-700 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent pointer-events-none transition-opacity duration-500 group-hover/card:opacity-80" />
                  <div className="absolute bottom-0 left-0 right-0 p-5 flex items-end justify-between">
                    <span className="font-black text-xl text-white truncate drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] max-w-[190px]">
                      {item.name}
                    </span>
                    <span className="text-[11px] text-cyan-300 font-bold bg-cyan-400/20 border border-cyan-400/50 px-4 py-1.5 rounded-full whitespace-nowrap shadow-[0_0_15px_rgba(34,211,238,0.4)] backdrop-blur-md">
                      預約查看
                    </span>
                  </div>
                </div>
              ))}
            </motion.div>
          </div>

          <div className="w-full mb-6 overflow-hidden h-8 flex items-center bg-cyan-950/20 border-y border-cyan-400/20 shadow-[0_0_15px_rgba(34,211,238,0.1)]">
            <motion.div
              className="flex whitespace-nowrap w-max"
              animate={{ x: [0, "-50%"] }}
              transition={{ repeat: Infinity, duration: 45, ease: "linear" }}
            >
              {[...Array(4)].map((_, index) => (
                <span key={index} className="px-4 flex items-center text-cyan-400 font-bold text-sm tracking-widest">
                  {textMarquee}
                </span>
              ))}
            </motion.div>
          </div>
        </div>

        <div className="relative z-20 w-full max-w-5xl flex flex-col items-center text-center px-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-4xl bg-black/40 backdrop-blur-3xl border-2 border-white/10 rounded-[2.5rem] p-2 flex items-center shadow-2xl mb-6 relative z-[110]"
          >
            <button className="p-3 md:p-4 rounded-2xl transition-all shrink-0 bg-white/5 hover:bg-white/10">
              <Mic className="w-5 h-5 md:w-6 md:h-6 text-cyan-400" />
            </button>

            <input
              type="text"
              placeholder="輸入關鍵字讓 AI 為您找房..."
              className="flex-1 min-w-0 bg-transparent border-none focus:ring-0 text-white text-sm md:text-lg font-bold px-3 md:px-6 placeholder:text-white/20"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && handleSearch()}
            />

            <button
              onClick={handleSearch}
              className="bg-cyan-400 hover:bg-cyan-300 text-black px-6 md:px-12 h-12 md:h-16 text-sm md:text-base font-black tracking-widest rounded-full md:rounded-[1.5rem] transition-all active:scale-95 shadow-xl whitespace-nowrap shrink-0"
            >
              AI 找房
            </button>
          </motion.div>

          <div className="grid grid-cols-3 gap-2 md:gap-8 w-full relative z-[105]">
            <div
              onClick={() => setActivePanel(activePanel === "location" ? null : "location")}
              className={`group h-28 md:h-40 bg-black/40 backdrop-blur-3xl border-2 rounded-[1.5rem] md:rounded-[2.5rem] transition-all cursor-pointer flex flex-col items-center justify-center gap-1 md:gap-3 relative ${
                activePanel === "location"
                  ? "border-cyan-400 shadow-[0_0_50px_rgba(34,211,238,0.4)]"
                  : "border-white/10 hover:border-white/30"
              }`}
            >
              <MapPin className="w-6 h-6 md:w-9 md:h-9 text-cyan-400 group-hover:scale-110 transition-transform" />
              <span className="font-black text-xs md:text-2xl tracking-[0.1em] md:tracking-[0.2em] text-white uppercase truncate px-1">
                {selectedLocation}
              </span>

              <AnimatePresence>
                {activePanel === "location" && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute top-[110%] left-0 right-0 bg-black/95 backdrop-blur-3xl border-2 border-cyan-400/50 rounded-[2.5rem] p-4 md:p-8 z-[120] shadow-2xl grid grid-cols-3 gap-2 md:gap-4 min-w-[320px]"
                  >
                    {regions.map((region) => (
                      <button
                        key={region}
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedLocation(region);
                          setActivePanel(null);
                        }}
                        className="py-2 md:py-4 rounded-xl md:rounded-2xl border border-white/5 hover:border-cyan-400 text-white font-bold hover:bg-cyan-400/10 text-[10px] md:text-sm"
                      >
                        {region}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div
              onClick={() => setActivePanel(activePanel === "date" ? null : "date")}
              className={`group h-28 md:h-40 bg-black/40 backdrop-blur-3xl border-2 rounded-[1.5rem] md:rounded-[2.5rem] transition-all cursor-pointer flex flex-col items-center justify-center gap-1 md:gap-3 relative ${
                activePanel === "date"
                  ? "border-cyan-400 shadow-[0_0_50px_rgba(34,211,238,0.4)]"
                  : "border-white/10 hover:border-white/30"
              }`}
            >
              <Calendar className="w-6 h-6 md:w-9 md:h-9 text-cyan-400 group-hover:scale-110 transition-transform" />
              <span className="font-black text-xs md:text-xl tracking-[0.05em] md:tracking-[0.1em] text-white uppercase truncate px-1">
                {checkInDate && checkOutDate
                  ? `${checkInDate.slice(5)} - ${checkOutDate.slice(5)}`
                  : checkInDate
                    ? checkInDate.slice(5)
                    : "入住 - 退房"}
              </span>

              <AnimatePresence>
                {activePanel === "date" && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    onClick={(event) => event.stopPropagation()}
                    className="absolute top-[110%] left-0 right-0 bg-black/95 backdrop-blur-3xl border-2 border-cyan-400/50 rounded-[2.5rem] p-6 md:p-8 z-[120] shadow-2xl flex flex-col gap-4 min-w-[300px]"
                  >
                    <label className="text-cyan-400 text-xs font-bold tracking-widest text-left pl-2">入住日期</label>
                    <input
                      type="date"
                      value={checkInDate}
                      style={{ colorScheme: "dark" }}
                      className="w-full bg-white/10 border border-cyan-400/50 rounded-2xl px-4 py-2 md:px-6 md:py-3 text-white font-bold text-sm md:text-lg cursor-pointer"
                      onChange={(event) => setCheckInDate(event.target.value)}
                    />

                    <label className="text-rose-500 text-xs font-bold tracking-widest text-left pl-2">退房日期</label>
                    <input
                      type="date"
                      value={checkOutDate}
                      style={{ colorScheme: "dark" }}
                      className="w-full bg-white/10 border border-rose-500/50 rounded-2xl px-4 py-2 md:px-6 md:py-3 text-white font-bold text-sm md:text-lg cursor-pointer"
                      onChange={(event) => setCheckOutDate(event.target.value)}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div
              onClick={() => setActivePanel(activePanel === "category" ? null : "category")}
              className={`group h-28 md:h-40 bg-black/40 backdrop-blur-3xl border-2 rounded-[1.5rem] md:rounded-[2.5rem] transition-all cursor-pointer flex flex-col items-center justify-center gap-1 md:gap-3 relative ${
                activePanel === "category"
                  ? "border-cyan-400 shadow-[0_0_50px_rgba(34,211,238,0.4)]"
                  : "border-white/10 hover:border-white/30"
              }`}
            >
              <LayoutList className="w-6 h-6 md:w-9 md:h-9 text-cyan-400 group-hover:scale-110 transition-transform" />
              <span className="font-black text-xs md:text-xl tracking-[0.05em] md:tracking-[0.1em] text-white uppercase truncate px-1">
                {selectedCategory === "所有民宿" ? "所有民宿" : `${selectedCategory} · ${guestCount}人`}
              </span>

              <AnimatePresence>
                {activePanel === "category" && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    onClick={(event) => event.stopPropagation()}
                    className="absolute top-[110%] right-0 bg-black/95 backdrop-blur-3xl border-2 border-cyan-400/50 rounded-[2.5rem] p-6 md:p-8 z-[120] shadow-2xl flex flex-col gap-6 min-w-[320px]"
                  >
                    <div className="grid grid-cols-2 gap-3">
                      {categories.map((category) => (
                        <button
                          key={category}
                          onClick={() => {
                            setSelectedCategory(category);
                            if (category === "兩人房") setGuestCount(2);
                            if (category === "四人房") setGuestCount(4);
                            if (category === "包棟民宿") setGuestCount(12);
                          }}
                          className={`py-3 rounded-2xl border font-bold text-xs md:text-sm transition-all ${
                            selectedCategory === category
                              ? "bg-cyan-400 text-black border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.5)]"
                              : "border-white/10 text-white hover:border-cyan-400 hover:bg-cyan-400/10"
                          }`}
                        >
                          {category}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-between bg-white/5 border border-white/10 rounded-2xl p-2">
                      <button
                        onClick={() => setGuestCount(Math.max(1, guestCount - 1))}
                        className="w-10 h-10 rounded-xl bg-white/10 text-white font-bold hover:bg-cyan-400 hover:text-black transition-colors"
                      >
                        -
                      </button>
                      <span className="text-white font-black text-xl">
                        {guestCount} <span className="text-sm font-normal text-white/50">人</span>
                      </span>
                      <button
                        onClick={() => setGuestCount(Math.min(30, guestCount + 1))}
                        className="w-10 h-10 rounded-xl bg-white/10 text-white font-bold hover:bg-cyan-400 hover:text-black transition-colors"
                      >
                        +
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-6 md:px-12 pt-12 pb-12 relative z-10">
        <RoomCategorySections demoListings={demoListings} onSelect={openListing} />
      </section>

      {SHOW_VENDOR_CLAIM && (
        <section className="relative z-10 pb-24">
          <VendorClaimBox />
        </section>
      )}

      {hasSearched && (
        <section className="max-w-[1440px] mx-auto px-6 md:px-12 pb-24 relative z-10">
          <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-black text-white tracking-tight">AI 精選結果</h2>
            <p className="text-slate-500 text-xs font-bold tracking-widest uppercase mt-2">
              Handpicked Legal Listings · AI Verified
            </p>
          </div>
          <span className="text-cyan-400 text-sm font-black">{filteredListings.length} 間符合</span>
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredListings.slice(0, 12).map((item) => (
            <button
              key={item.id}
              onClick={() => openListing(item)}
              className="text-left bg-white/5 border border-white/10 rounded-[2rem] overflow-hidden hover:border-cyan-400/50 transition-all group"
            >
              <div className="aspect-[16/10] overflow-hidden bg-black">
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                />
              </div>
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-black text-white text-lg truncate">{item.name}</h3>
                  <span className="text-[10px] text-cyan-300 border border-cyan-400/30 rounded-full px-3 py-1">
                    {item.category || item.type || "民宿"}
                  </span>
                </div>
                <p className="text-slate-400 text-sm line-clamp-2">{item.description}</p>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-cyan-400 font-black">
                    NT$ {(item.weekdayPrice || item.price || 0).toLocaleString()}
                  </span>
                  <span className="text-white/40 text-xs">預約查看 →</span>
                </div>
              </div>
            </button>
          ))}
        </div>
        </section>
      )}

      <AnimatePresence>
        {selectedListing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1000] flex items-center justify-center p-4 md:p-10 pointer-events-none"
          >
            <div
              onClick={() => setSelectedListing(null)}
              className="absolute inset-0 bg-black/95 backdrop-blur-xl pointer-events-auto"
            />

            <motion.div
              initial={{ y: 50, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 50, opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-7xl h-full bg-slate-900 border border-white/10 rounded-[3rem] overflow-hidden shadow-2xl flex flex-col pointer-events-auto"
            >
              <div className="bg-black/50 border-b border-white/10 px-8 py-6 flex items-center justify-between">
                <div className="flex items-center gap-6">
                  <div className="bg-cyan-400 text-black px-4 py-2 rounded-full font-black text-xs tracking-widest uppercase">
                    {selectedListing.region || "宜蘭"}
                  </div>
                  <h2 className="text-3xl font-black tracking-tighter text-white">{selectedListing.name}</h2>
                </div>

                <button
                  onClick={() => setSelectedListing(null)}
                  className="p-3 rounded-2xl bg-white/5 hover:bg-red-500/20 transition-all"
                >
                  <X size={28} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 md:p-10 grid lg:grid-cols-12 gap-6 md:gap-10 custom-scrollbar">
                <div className="lg:col-span-8 space-y-6">
                  <div className="aspect-[16/9] bg-black/40 rounded-[2.5rem] overflow-hidden border border-white/10 flex items-center justify-center shadow-inner">
                    <img
                      src={selectedListing.imageUrl}
                      alt={selectedListing.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="bg-white/5 rounded-[2rem] p-6 border border-white/10 shadow-lg">
                      <h4 className="text-sm font-black text-cyan-400 tracking-widest uppercase mb-4 border-b border-white/10 pb-2">
                        民宿介紹
                      </h4>
                      <p className="text-white/80 leading-relaxed text-sm whitespace-pre-line">
                        {selectedListing.detailedDescription ||
                          selectedListing.description ||
                          "官方認證優質民宿，為您開啟蘭陽平原的經典之旅。"}
                      </p>
                    </div>

                    <div className="bg-white/5 rounded-[2rem] p-6 border border-white/10 shadow-lg">
                      <h4 className="text-sm font-black text-cyan-400 tracking-widest uppercase mb-4 border-b border-white/10 pb-2">
                        業者回覆內容
                      </h4>
                      <div className="h-[300px] bg-black/40 rounded-xl border border-white/5 flex items-center justify-center text-white/30 text-sm font-bold">
                        對話功能準備中 · 旅客與業者可直接溝通
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-4 space-y-6 flex flex-col">
                  <div className="bg-white/5 rounded-[2rem] p-6 border border-white/10 shadow-lg">
                    <h4 className="text-sm font-black text-white tracking-widest uppercase mb-4 border-b border-white/10 pb-2">
                      民宿設施
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      {["WIFI", "停車場", "烤肉", "KTV", "廚房", "電梯", "寵物", "麻將"].map((facility) => (
                        <label key={facility} className="flex items-center gap-3 cursor-pointer group">
                          <div className="w-5 h-5 border border-cyan-400/50 rounded flex items-center justify-center bg-cyan-400/10 text-cyan-400 shadow-inner">
                            <span className="text-xs">✓</span>
                          </div>
                          <span className="text-sm font-bold text-white/80 group-hover:text-white transition-colors">
                            {facility}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="bg-black/40 rounded-[2rem] p-6 border border-white/10 shadow-lg space-y-6 flex-1">
                    <div className="space-y-3 border-b border-white/10 pb-4">
                      <div className="flex justify-between items-center">
                        <span className="text-white/40 font-black text-xs tracking-widest">平日金額</span>
                        <span className="text-2xl font-black text-cyan-400">
                          NT$ {(selectedListing.weekdayPrice || selectedListing.price || 0).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-white/40 font-black text-xs tracking-widest">假日金額</span>
                        <span className="text-2xl font-black text-rose-400">
                          NT$ {(selectedListing.weekendPrice || Math.floor((selectedListing.price || 0) * 1.3)).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-bold text-white/60 block mb-1">入住日期</label>
                          <input
                            type="date"
                            value={modalCheckIn}
                            onChange={(event) => setModalCheckIn(event.target.value)}
                            style={{ colorScheme: "dark" }}
                            className="w-full bg-white/5 border border-cyan-400/30 rounded-xl px-3 py-2 text-sm text-white font-bold cursor-pointer"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-white/60 block mb-1">退房日期</label>
                          <input
                            type="date"
                            value={modalCheckOut}
                            onChange={(event) => setModalCheckOut(event.target.value)}
                            style={{ colorScheme: "dark" }}
                            className="w-full bg-white/5 border border-cyan-400/30 rounded-xl px-3 py-2 text-sm text-white font-bold cursor-pointer"
                          />
                        </div>
                      </div>

                      <button
                        onClick={() => setShowPaymentInfo(true)}
                        className="w-full py-4 bg-cyan-400 text-black font-black text-base tracking-widest rounded-xl shadow-[0_0_20px_rgba(34,211,238,0.4)] hover:scale-105 transition-transform"
                      >
                        預約付款
                      </button>
                    </div>

                    <div
                      className={`bg-rose-500/10 border border-rose-500/30 rounded-xl p-4 text-sm space-y-2 mt-4 shadow-inner transition-all ${
                        showPaymentInfo ? "opacity-100 block" : "opacity-0 hidden"
                      }`}
                    >
                      <h5 className="font-black text-rose-400 flex items-center gap-2 mb-2">收款資訊</h5>
                      <div className="text-rose-100/90 space-y-1.5 font-bold text-xs tracking-wide">
                        <p>
                          銀行代碼：<strong className="text-rose-200">700 (中華郵政)</strong>
                        </p>
                        <p>
                          收款帳號：<strong className="text-rose-200">01113210147214</strong>
                        </p>
                        <p>
                          戶名：<strong className="text-rose-200">林志鴻</strong>
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-rose-500/30">
                        <p className="text-base font-black text-cyan-400 tracking-wide">
                          💸 應付預約金 (10% 手續費)
                          {bookingNights > 1 && (
                            <span className="text-xs text-cyan-400/70"> / 共 {bookingNights} 晚</span>
                          )}
                          ：
                          <span className="text-xl text-cyan-300">
                            NT$ {Math.floor((selectedListing.weekdayPrice || selectedListing.price || 0) * bookingNights * 0.1).toLocaleString()}
                          </span>
                        </p>
                      </div>
                      <p className="mt-4 mb-4 text-sky-400 text-xs text-left leading-relaxed font-normal border-t border-white/10 pt-3">
                        <strong>實名履約保證：</strong>
                        10%訂金由負責人林志鴻專戶收取，享消保法保障；90%尾款現場付！
                        <br />
                        (客服:0903-275-025)
                      </p>
                    </div>
                  </div>

                  <div className="bg-white/5 rounded-[2rem] p-6 border border-white/10 flex flex-col items-center justify-center min-h-[120px] shadow-lg">
                    <MapPin className="text-cyan-400/40 w-8 h-8 mb-2" />
                    <span className="text-white/40 text-xs font-black tracking-widest uppercase">地圖載入中...</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Home;





