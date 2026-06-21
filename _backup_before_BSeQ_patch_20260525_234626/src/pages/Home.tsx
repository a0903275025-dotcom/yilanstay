import React, { useState, useMemo } from 'react';
import {
  MapPin,
  Calendar,
  LayoutList,
  Sparkles,
  X,
  Star,
  ArrowRight,
  Mic,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppContext } from '../context/AppContext';
import Navbar from '../components/Navbar';
import BBCard from '../components/BBCard';
import { Vendor } from '../types';

const Home: React.FC = () => {
  const { bandbs, vendors, platformSettings, trackEvent } = useAppContext();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('宜蘭全境');
  const [selectedCategory, setSelectedCategory] = useState('所有民宿');
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);

  const activeVendors = useMemo(() => vendors.filter(v => v.isActive), [vendors]);

  const handleSearch = () => {
    trackEvent('ai_search_click', { query: searchQuery });
  };

  const filteredListings = useMemo(() => {
    return bandbs
      .filter(b => b.isLegal)
      .filter(b => {
        if (selectedLocation === '宜蘭全境') return true;
        return b.region === selectedLocation;
      })
      .filter(b => {
        if (selectedCategory === '所有民宿') return true;
        return b.category === selectedCategory;
      })
      .filter(b => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return b.name.toLowerCase().includes(q) || b.address.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const profitScore = (type: string | undefined) =>
          type === '獨棟' ? 1000 : type === '兩人房' ? 500 : 100;
        const totalA = profitScore(a.type) + ((a.rating || 0) * 10) + ((a.pay_weight || 0) * 50);
        const totalB = profitScore(b.type) + ((b.rating || 0) * 10) + ((b.pay_weight || 0) * 50);
        return totalB - totalA;
      });
  }, [bandbs, selectedLocation, selectedCategory, searchQuery]);

  return (
    <div className="min-h-screen bg-[#020617] text-white font-sans selection:bg-cyan-400/30 selection:text-cyan-300 overflow-x-hidden">
      <Navbar />

      {/* Hero Section */}
      <section className="relative min-h-[85vh] flex flex-col items-center justify-center px-6 overflow-hidden">
        {/* 背景 */}
        <div className="absolute inset-0 z-0">
          <img
            src="/yilan_night_view_hero.png"
            alt="Yilan Night View"
            className="w-full h-full object-cover scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/25 to-[#020617]" />
        </div>

        {/* 旗艦 LOGO */}
        <div className="relative z-10 flex flex-col items-center mb-10 mt-16 animate-fade-in text-center">
          <h1 className="text-7xl md:text-9xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-500 drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
            Yilan Stay
          </h1>
          <div className="mt-4 px-6 py-1.5 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full shadow-lg border border-white/20 inline-flex items-center">
            <span className="text-[10px] md:text-xs font-black text-white tracking-[0.2em] flex items-center gap-1">
              ★ 宜蘭指標型民宿訂房平台
            </span>
          </div>
        </div>

        {/* 搜尋 + 按鈕區 */}
        <div className="relative z-10 w-full max-w-2xl flex flex-col items-center gap-6 my-6">

          {/* AI 智慧搜尋框 */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full"
          >
            <div className="relative bg-white rounded-full flex items-center p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.4)] border-2 border-transparent focus-within:border-cyan-400 transition-all overflow-hidden">
              {/* 麥克風圖示 */}
              <div className="pl-5 text-cyan-500 shrink-0">
                <Mic size={22} className="animate-pulse" />
              </div>
              <input
                type="text"
                id="ai-search-input"
                placeholder="輸入關鍵字讓 AI 為您找房..."
                className="w-full bg-transparent border-none focus:ring-0 text-slate-800 text-base md:text-lg font-bold placeholder-slate-400 px-4"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
              <button
                id="ai-search-btn"
                onClick={handleSearch}
                className="bg-cyan-500 hover:bg-cyan-400 text-white h-13 px-5 md:px-8 rounded-full flex items-center justify-center transition-all transform hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(6,182,212,0.4)] cursor-pointer font-black text-sm tracking-widest gap-2 whitespace-nowrap"
              >
                <Sparkles size={16} />
                <span className="hidden md:inline">AI 找房</span>
              </button>
            </div>
          </motion.section>

          {/* 三大功能按鈕：宜蘭全境 / 入住 - 退房 / 所有民宿 */}
          <div className="flex flex-wrap justify-center gap-4 w-full px-2">
            <button
              id="filter-location"
              onClick={() => setSelectedLocation('宜蘭全境')}
              className="flex items-center gap-2 px-6 py-4 bg-black/60 backdrop-blur-md rounded-2xl text-white font-black text-xs md:text-sm shadow-xl border border-white/15 hover:border-cyan-500/60 hover:bg-black/80 transition-all"
            >
              <MapPin size={16} className="text-cyan-400" /> 宜蘭全境
            </button>
            <button
              id="filter-checkin"
              className="flex items-center gap-2 px-6 py-4 bg-black/60 backdrop-blur-md rounded-2xl text-white font-black text-xs md:text-sm shadow-xl border border-white/15 hover:border-cyan-500/60 hover:bg-black/80 transition-all"
            >
              <Calendar size={16} className="text-cyan-400" /> 入住 - 退房
            </button>
            <button
              id="filter-all-bnb"
              onClick={() => setSelectedCategory('所有民宿')}
              className="flex items-center gap-2 px-6 py-4 bg-black/60 backdrop-blur-md rounded-2xl text-white font-black text-xs md:text-sm shadow-xl border border-white/15 hover:border-cyan-500/60 hover:bg-black/80 transition-all"
            >
              <LayoutList size={16} className="text-cyan-400" /> 所有民宿
            </button>
          </div>
        </div>
      </section>

      {/* 民宿列表 */}
      <main className="max-w-7xl mx-auto px-6 py-20 bg-gradient-to-b from-white/5 to-transparent">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8 mb-14">
          <div className="text-center md:text-left">
            <h2 className="text-3xl font-black tracking-[0.08em] text-white">精選宜蘭民宿</h2>
            <p className="text-slate-500 mt-2 font-bold tracking-widest text-[10px] uppercase opacity-60">
              Handpicked Legal Listings · AI Verified
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            {['所有民宿', '兩人房', '四人房', '包棟民宿', '特色民宿'].map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-6 py-2.5 rounded-xl text-xs font-black transition-all tracking-[0.2em] uppercase border ${
                  selectedCategory === cat
                    ? 'bg-cyan-500 border-cyan-500 text-white shadow-lg shadow-cyan-500/20'
                    : 'bg-white/5 text-slate-500 border-white/10 hover:bg-white/10'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* 民宿卡片 Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10 px-2 py-6">
          {filteredListings.map((item, idx) => (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="bg-white/5 backdrop-blur-3xl p-8 rounded-[3rem] border border-white/10 hover:border-cyan-500/40 hover:shadow-[0_0_50px_rgba(6,182,212,0.15)] transition-all cursor-pointer group flex flex-col justify-between"
            >
              {/* 頂部：排名與房型標籤 */}
              <div className="flex justify-between items-start mb-6">
                <span className="text-5xl font-black text-white/10 group-hover:text-cyan-500 transition-colors leading-none">
                  {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                </span>
                <span className={`px-5 py-1.5 rounded-full text-xs font-black tracking-widest uppercase ${
                  item.type === '獨棟'
                    ? 'bg-amber-400 text-black shadow-[0_0_20px_rgba(251,191,36,0.5)]'
                    : 'bg-blue-500 text-white'
                }`}>
                  {item.type || '精選房型'}
                </span>
              </div>

              {/* 中間：名稱與價位 */}
              <div>
                <h5 className="font-black text-white text-2xl mb-2 group-hover:text-cyan-400 transition-colors">{item.name}</h5>
                <p className="text-cyan-400 font-black text-xl mb-6">NT$ {item.price.toLocaleString()} 起</p>
              </div>

              {/* 底部：評分 + 青藍色「預約查閱」按鈕 */}
              <div className="pt-6 border-t border-white/10 flex justify-between items-center mt-auto">
                <div className="flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-400 fill-current" />
                  <span className="text-sm font-black text-zinc-400">Google {item.rating || 4.5} 星</span>
                </div>
                <button
                  className="bg-cyan-500 hover:bg-cyan-400 text-white px-6 py-3 rounded-2xl text-xs font-black transition-all flex items-center gap-2 uppercase tracking-widest shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_30px_rgba(6,182,212,0.5)]"
                  onClick={(e) => {
                    e.stopPropagation();
                    window.location.href = `/pay?merchant_id=${item.id}&amount=${item.price}&name=${encodeURIComponent(item.name)}&deposit=10`;
                  }}
                >
                  預約查閱 <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        {filteredListings.length === 0 && (
          <div className="py-40 text-center opacity-20">
            <Sparkles size={64} className="mx-auto mb-6 text-slate-400" />
            <p className="text-2xl font-black tracking-widest uppercase">No matching listings found</p>
          </div>
        )}
      </main>

      {/* 業者 Modal */}
      <AnimatePresence>
        {selectedVendor && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedVendor(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ y: 50, opacity: 0, scale: 0.9 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 50, opacity: 0, scale: 0.9 }}
              className="relative w-full max-w-[440px] bg-[#0f172a] border border-white/10 rounded-[2.5rem] p-10 overflow-hidden shadow-2xl"
            >
              <div className="absolute top-0 right-0 p-6">
                <button
                  onClick={() => setSelectedVendor(null)}
                  className="p-2 rounded-full bg-white/5 hover:bg-white/10 transition-colors"
                >
                  <X size={20} className="text-white/60" />
                </button>
              </div>
              <div className="mt-4">
                <div className="text-[10px] text-cyan-400 font-black tracking-[0.4em] uppercase mb-4">Official Partner</div>
                <h3 className="text-3xl font-black mb-6 tracking-tight text-white">{selectedVendor.name}</h3>
                <p className="text-slate-400 leading-relaxed tracking-wide text-sm mb-12">
                  {selectedVendor.description || "這是一家通過 YilanStay 認證的官方合作業者。我們確保為您提供最優質的宜蘭住宿體驗。"}
                </p>
                <button
                  onClick={() => setSelectedVendor(null)}
                  className="w-full py-4 bg-cyan-500 text-white font-black rounded-2xl hover:bg-cyan-400 transition-all tracking-[0.2em] uppercase"
                >
                  關閉預覽
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Home;
