import React, { useState, useMemo } from 'react';
import { 
  MapPin, 
  Calendar, 
  Users,
  Sparkles,
  X,
  Star,
  ArrowRight,
  Mic,
  MicOff,
  MessageCircle,
  CreditCard,
  ShieldCheck,
  LogIn,
  Home as HomeIIcon
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppContext } from '../context/AppContext';
import Navbar from '../components/Navbar';
import BBCard from '../components/BBCard';
import { BAndB } from '../types';
import ChatWindow from '../components/ChatWindow';



const Home: React.FC = () => {
  const { bandbs, vendors, platformSettings, trackEvent, user } = useAppContext();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('宜蘭全境');
  const [selectedCategory, setSelectedCategory] = useState('所有民宿');
  const [selectedVendor, setSelectedVendor] = useState<BAndB | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  
  // 新版下拉面板進階選項狀態
  const [activePanel, setActivePanel] = useState<'location' | 'date' | 'category' | null>(null);
  const [checkOutDate, setCheckOutDate] = useState<string>('');
  const [guestCount, setGuestCount] = useState<number>(2);
  const [isRecording, setIsRecording] = useState(false);

  // 語音辨識實作
  const handleVoiceSearch = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("您的瀏覽器不支援語音辨識，請使用 Chrome 或 Safari。");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'zh-TW';
    recognition.interimResults = false;

    recognition.onstart = () => setIsRecording(true);
    recognition.onend = () => setIsRecording(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setSearchQuery(transcript);
      // 錄製結束後延遲一下自動搜尋，增加科技感
      setTimeout(() => {
         const resultsElement = document.getElementById('listings-grid');
         if (resultsElement) resultsElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 500);
    };

    if (isRecording) {
      recognition.stop();
    } else {
      recognition.start();
    }
  };

  // 計算天數與訂金邏輯
  const nightsCount = useMemo(() => {
    if (!selectedDate || !checkOutDate) return 0;
    const start = new Date(selectedDate);
    const end = new Date(checkOutDate);
    const diffTime = end.getTime() - start.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  }, [selectedDate, checkOutDate]);

  const isDateSelected = nightsCount > 0;

  const districts = ['宜蘭全境', '宜蘭市', '羅東鎮', '礁溪鄉', '頭城鎮', '蘇澳鎮', '冬山鄉', '五結鄉', '三星鄉', '壯圍鄉', '員山鄉', '大同鄉', '南澳鄉'];
  const categories = ['所有民宿', '兩人房', '四人房', '包棟民宿', '特色民宿'];

  const activeVendors = useMemo(() => vendors.filter(v => v.isActive), [vendors]);

  const handleSearch = () => {
    trackEvent('ai_search_click', { query: searchQuery });
    const resultsElement = document.getElementById('listings-grid');
    if (resultsElement) {
      resultsElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: window.innerHeight * 0.8, behavior: 'smooth' });
    }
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
        // 【霸主指令】排序邏輯：利潤 > 品質 > 廣告權重
        const profitScore = (type: string | undefined) => (type === '獨棟' ? 1000 : (type === '兩人房' ? 500 : 100));
        const totalA = profitScore(a.type) + ((a.rating || 0) * 10) + ((a.pay_weight || 0) * 50);
        const totalB = profitScore(b.type) + ((b.rating || 0) * 10) + ((b.pay_weight || 0) * 50);
        return totalB - totalA;
      });
  }, [bandbs, selectedLocation, selectedCategory, searchQuery]);

  // 【獲利矩陣】權重優先 Top 5 擷取邏輯
  const top2Person = useMemo(() => 
    bandbs.filter(b => b.isLegal && (b.type === '兩人房' || b.category === '兩人房'))
      .sort((a, b) => (b.pay_weight || 0) - (a.pay_weight || 0) || (b.priority || 0) - (a.priority || 0))
      .slice(0, 5), 
  [bandbs]);

  const topWhole = useMemo(() => 
    bandbs.filter(b => b.isLegal && (b.category === '包棟民宿' || b.type === '包棟民宿' || b.type === '獨棟'))
      .sort((a, b) => (b.pay_weight || 0) - (a.pay_weight || 0) || (b.priority || 0) - (a.priority || 0))
      .slice(0, 5), 
  [bandbs]);

  const top4Person = useMemo(() => 
    bandbs.filter(b => b.isLegal && (b.type === '四人房' || b.category === '四人房'))
      .sort((a, b) => (b.pay_weight || 0) - (a.pay_weight || 0) || (b.priority || 0) - (a.priority || 0))
      .slice(0, 5), 
  [bandbs]);

  const topSpecial = useMemo(() => 
    bandbs.filter(b => b.isLegal && (b.isAdPriority || b.category === '特色民宿'))
      .sort((a, b) => (b.pay_weight || 0) - (a.pay_weight || 0) || (b.priority || 0) - (a.priority || 0))
      .slice(0, 5), 
  [bandbs]);

  return (
    <div className="min-h-screen bg-[#020617] text-white font-sans selection:bg-[#39FF14]/30 selection:text-[#39FF14] overflow-x-hidden">
      <Navbar />
      
      {/* Hero Section: 大幅增加間距，確保在手機版搜尋框完全位於背景圖文字下方 */}
      <section className="relative min-h-[60vh] md:min-h-[85vh] flex flex-col items-center justify-end px-4 md:px-6 pb-8 md:pb-16 pt-40">
        {/* 背景素材 */}
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1542332213-9b5a5a3fab35?auto=format&fit=crop&q=85&w=1920" 
            alt="Yilan Sunrise" 
            className="w-full h-full object-cover object-center scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/20 to-[#020617]"></div>
        </div>

        {/* 徹底移除 React 渲染的標題與多餘按鈕 */}

        {/* 搜尋列 + 業者跑馬燈 + 三大按鈕群組 */}
        <div className="relative z-10 w-full max-w-2xl flex flex-col gap-5">
          
          {/* AI 找房框 */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full relative bg-white border-[3px] border-amber-400 flex items-center p-1 rounded-lg overflow-hidden lg:h-16 shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
          >
             <button 
                onClick={handleVoiceSearch}
                className={`flex items-center justify-center px-6 transition-all border-r border-slate-100 group ${isRecording ? 'bg-red-50' : 'bg-slate-50/50 hover:bg-white'}`}
             >
                {isRecording ? (
                  <MicOff size={48} className="text-red-500 animate-pulse" />
                ) : (
                  <Mic size={48} className="text-[#39FF14] group-hover:scale-110 transition-transform drop-shadow-[0_0_10px_rgba(57,255,20,0.5)]" />
                )}
             </button>
             <input 
                type="text" 
                placeholder="AI不只會找房還能提供更多需求" 
                className="w-full bg-transparent border-none focus:ring-0 text-blue-400 text-xl font-black placeholder-slate-400 px-4"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
             />
             <button 
                onClick={handleSearch}
                className="bg-amber-400 hover:bg-amber-300 text-black px-6 md:px-10 h-full py-3 shrink-0 flex items-center justify-center transition-all font-black tracking-widest text-lg"
             >
                AI找房
             </button>
          </motion.div>

          {/* 草稿中的文字跑馬燈 - 已升級為老闆指定的紫色視覺 */}
          {activeVendors.length > 0 && (
            <div className="w-full bg-purple-500/10 border border-purple-400/30 rounded-md py-2 px-4 shadow-[0_0_15px_rgba(168,85,247,0.2)] backdrop-blur-sm">
              <div className="overflow-hidden whitespace-nowrap">
                <div 
                  className="inline-block animate-marquee-slow hover:[animation-play-state:paused] cursor-pointer text-purple-400 font-black text-sm tracking-widest uppercase drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]"
                  style={{ animationDuration: '45s' }}
                >
                  {activeVendors.concat(activeVendors).map((v, i) => (
                    <span 
                      key={i} 
                      onClick={() => {
                         const match = bandbs.find(b => b.id === String(v.id));
                         if (match) setSelectedVendor(match);
                      }}
                      className="mx-8 hover:text-amber-400 transition-colors"
                    >
                      [{v.region || "宜蘭"}] ｜ {v.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 三大方塊狀按鈕 (Boxy) 帶下拉選項功能 - 已升級為自訂展開面板 */}
          <div className="relative w-full z-30">
            <div className="grid grid-cols-3 gap-3 w-full border-b border-transparent pb-4 md:pb-0">
               <div 
                 onClick={() => setActivePanel(activePanel === 'location' ? null : 'location')}
                 className={`relative aspect-square bg-black/60 hover:bg-black/80 rounded-xl border-2 transition-all group overflow-hidden cursor-pointer ${activePanel === 'location' ? 'border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.5)]' : 'border-white/20'}`}
               >
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 pointer-events-none">
                    <MapPin size={28} className="text-amber-500 group-hover:scale-110 transition-transform" /> 
                    <span className="font-black text-xs md:text-sm tracking-widest text-white/90">{selectedLocation === '宜蘭全境' ? '全境探索' : selectedLocation}</span>
                  </div>
               </div>

               <div 
                 onClick={() => setActivePanel(activePanel === 'date' ? null : 'date')}
                 className={`relative aspect-square bg-black/60 hover:bg-black/80 rounded-xl border-2 transition-all group overflow-hidden cursor-pointer ${activePanel === 'date' ? 'border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.5)]' : 'border-white/20'}`}
               >
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 pointer-events-none">
                    <Calendar size={28} className="text-amber-500 group-hover:scale-110 transition-transform" /> 
                    <span className="font-black text-[10px] md:text-sm tracking-tight text-white/90">{selectedDate ? selectedDate.substring(5).replace('-', '/') : '選擇日期'}</span>
                  </div>
               </div>

               <div 
                 onClick={() => setActivePanel(activePanel === 'category' ? null : 'category')}
                 className={`relative aspect-square bg-black/60 hover:bg-black/80 rounded-xl border-2 transition-all group overflow-hidden cursor-pointer ${activePanel === 'category' ? 'border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.5)]' : 'border-white/20'}`}
               >
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 md:gap-2 pointer-events-none px-1">
                    <Users size={24} className="text-amber-500 group-hover:scale-110 transition-transform md:w-7 md:h-7" /> 
                    <span className="font-black text-[9px] md:text-xs lg:text-sm tracking-normal md:tracking-widest text-white/90 truncate w-full text-center px-1">
                      {selectedCategory === '所有民宿' ? '選房型' : selectedCategory}
                    </span>
                  </div>
               </div>
            </div>

            {/* 展開之浮動面板 (共用容器) - 淺色高質感底色 */}
            <AnimatePresence>
              {activePanel && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute top-full left-0 w-full mt-2 bg-white/70 backdrop-blur-2xl border-[3px] border-amber-400 rounded-3xl p-5 shadow-[0_20px_60px_rgba(0,0,0,0.8)] z-[300] text-slate-800"
                >
                  {/* 分區 1: 全境探索選單 - 修正為 Grid 對齊 */}
                  {activePanel === 'location' && (
                    <div className="min-h-[220px]">
                      <h3 className="text-lg font-black text-slate-800 mb-3 border-b-2 border-slate-200 pb-2 flex justify-between items-center">
                        選擇地區
                        <X size={20} className="cursor-pointer text-slate-400 hover:text-slate-800" onClick={() => setActivePanel(null)} />
                      </h3>
                      <div className="grid grid-cols-3 gap-2">
                        {districts.map(loc => (
                          <button 
                            key={loc}
                            onClick={() => { setSelectedLocation(loc); setActivePanel(null); }}
                            className={`px-4 py-2 rounded-full text-sm font-bold border-2 transition-all shadow-sm ${selectedLocation === loc ? 'bg-amber-500 border-amber-600 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-amber-400 hover:bg-amber-50'}`}
                          >
                            {loc}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 分區 2: 選擇日期選單 (兩個日曆) */}
                  {activePanel === 'date' && (
                    <div>
                      <h3 className="text-lg font-black text-slate-800 mb-4 border-b-2 border-slate-200 pb-2 flex justify-between items-center">
                        設定入住階段
                        <X size={20} className="cursor-pointer text-slate-400 hover:text-slate-800" onClick={() => setActivePanel(null)} />
                      </h3>
                      <div className="flex flex-col md:flex-row gap-5">
                        <div className="flex-1 bg-white p-3 rounded-2xl border-2 border-slate-100 shadow-sm relative overflow-hidden group hover:border-amber-300 transition-colors">
                          <label className="text-xs font-black text-amber-600 mb-2 block uppercase tracking-widest">入住日期 (Check-in)</label>
                          <input 
                            type="date" 
                            className="w-full bg-transparent px-2 py-2 text-slate-900 font-black outline-none cursor-pointer [color-scheme:light]" 
                            value={selectedDate} 
                            onChange={(e) => setSelectedDate(e.target.value)} 
                          />
                        </div>
                        <div className="flex-1 bg-white p-3 rounded-2xl border-2 border-slate-100 shadow-sm relative overflow-hidden group hover:border-amber-300 transition-colors">
                          <label className="text-xs font-black text-indigo-500 mb-2 block uppercase tracking-widest">退房日期 (Check-out)</label>
                          <input 
                            type="date" 
                            className="w-full bg-transparent px-2 py-2 text-slate-900 font-black outline-none cursor-pointer [color-scheme:light]" 
                            value={checkOutDate} 
                            min={selectedDate}
                            onChange={(e) => setCheckOutDate(e.target.value)} 
                          />
                        </div>
                      </div>
                      <div className="mt-5 text-right">
                        <button onClick={() => setActivePanel(null)} className="w-full md:w-auto px-6 py-3 bg-slate-900 text-white font-black rounded-xl shadow-md hover:bg-amber-500 transition-all tracking-wider text-sm">確認日期</button>
                      </div>
                    </div>
                  )}

                  {/* 分區 3: 選房型與人數選單 */}
                  {activePanel === 'category' && (
                    <div className="min-h-[220px]">
                      <h3 className="text-lg font-black text-slate-800 mb-3 border-b-2 border-slate-200 pb-2 flex justify-between items-center">
                        選擇房型與人數
                        <X size={20} className="cursor-pointer text-slate-400 hover:text-slate-800" onClick={() => setActivePanel(null)} />
                      </h3>
                      
                      <div className="mb-6">
                        <label className="text-sm font-black text-slate-500 mb-3 block">房型類別</label>
                        <div className="flex flex-wrap gap-2">
                          {categories.map(cat => (
                            <button 
                              key={cat}
                              onClick={() => setSelectedCategory(cat)}
                              className={`px-4 py-2 rounded-xl text-sm font-bold border-2 transition-all shadow-sm ${selectedCategory === cat ? 'bg-amber-500 border-amber-600 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-amber-400 hover:bg-amber-50'}`}
                            >
                              {cat}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="mb-2 bg-white border-2 border-slate-100 p-4 rounded-2xl shadow-sm hover:border-amber-200 transition-colors">
                        <div className="flex justify-between items-center">
                          <span className="font-black text-slate-700 tracking-wider">總入住人數</span>
                          <div className="flex items-center gap-4 bg-slate-50 px-2 py-1 rounded-full border border-slate-200">
                            <button 
                              onClick={() => setGuestCount(Math.max(1, guestCount - 1))} 
                              className="w-8 h-8 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-600 hover:bg-amber-500 hover:text-white font-black text-xl shadow-sm transition-colors"
                            >-</button>
                            <span className="font-black text-xl w-6 text-center text-slate-900">{guestCount}</span>
                            <button 
                              onClick={() => setGuestCount(guestCount + 1)} 
                              className="w-8 h-8 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-600 hover:bg-amber-500 hover:text-white font-black text-xl shadow-sm transition-colors"
                            >+</button>
                          </div>
                        </div>
                      </div>

                      <div className="mt-8 text-right">
                        <button onClick={() => setActivePanel(null)} className="w-full px-6 py-4 bg-slate-900 text-white font-black rounded-2xl shadow-xl hover:bg-amber-500 transition-all tracking-[0.3em] text-base">確認篩選條件</button>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* 橫向滾動卡片區：業者跑馬燈 */}
      <section className="max-w-7xl mx-auto px-0 pt-10 pb-6">
        <div className="px-6 mb-4 flex items-center justify-between">
            <h2 className="text-xl font-black text-amber-500 border-l-4 border-amber-500 pl-3 tracking-widest">業者跑馬燈</h2>
            <div className="flex gap-2">
                <ArrowRight className="w-5 h-5 text-white/40 rotate-180 animate-pulse" />
                <ArrowRight className="w-5 h-5 text-white/40 animate-pulse" />
            </div>
        </div>
        
        <style>{`
          @keyframes slide-left {
            from { transform: translateX(0); }
            to { transform: translateX(-50%); }
          }
          @keyframes slide-left {
            from { transform: translateX(0); }
            to { transform: translateX(-50%); }
          }
          .vendor-scroller {
            display: flex;
            width: max-content;
            animation: slide-left 25s linear infinite;
          }
          .vendor-scroller:hover {
            animation-play-state: paused;
          }
        `}</style>
        
        <div className="overflow-hidden w-full relative group py-2">
          {/* 使用 vendor-scroller 套用無限自動滾動動畫 (hover 暫停) */}
          <div className="vendor-scroller gap-4 px-6 mb-2">
              {/* 複製兩次，確保無限循環時無接縫 */}
              {[...filteredListings.slice(0, 8), ...filteredListings.slice(0, 8)].map((item, idx) => (
                  <div 
                      key={item.id + '-' + idx} 
                      className="shrink-0 w-48 md:w-64 h-64 bg-[#0a0f1c] border-2 border-amber-900/40 rounded-2xl flex flex-col overflow-hidden relative transition-all cursor-pointer shadow-lg hover:border-amber-400 hover:scale-[1.02]"
                      onClick={() => setSelectedVendor(item)}
                  >
                      <div className="h-[66%] bg-slate-800 w-full relative border-b border-amber-500/20">
                          <div className="absolute inset-0 bg-gradient-to-tr from-amber-600/40 to-black/80"></div>
                          <div className="absolute bottom-2 left-2 bg-black/60 px-2 py-1 rounded text-[10px] font-black tracking-widest text-[#FF1493]">
                              ★ STARRY VIP
                          </div>
                      </div>
                      <div className="p-3 flex flex-col justify-between flex-grow">
                          <h4 className="font-black text-[15px] md:text-base truncate text-white/90 group-hover:text-amber-500">{item.name}</h4>
                          <div className="flex items-center justify-between mt-auto">
                              <span className="text-[10px] md:text-xs text-amber-500 font-bold truncate pr-1">{item.type || '精選業者'}</span>
                              <span className="text-[9px] bg-amber-500 text-black px-2 py-1 rounded-full animate-pulse font-black whitespace-nowrap">立即預訂</span>
                          </div>
                      </div>
                  </div>
              ))}
          </div>

          {/* 左右黑幕邊緣漸層，讓滾動進出的卡片更平滑 */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-16 md:w-32 bg-gradient-to-r from-[#020617] to-transparent"></div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-16 md:w-32 bg-gradient-to-l from-[#020617] to-transparent"></div>
        </div>
      </section>

      {/* 底部兩欄直立名單：業者清單 (草稿底部的 業者 業者) */}
      <main id="listings-grid" className="max-w-7xl mx-auto px-6 py-6 mb-24 bg-gradient-to-b from-white/5 to-transparent rounded-t-[3rem]">
        <div className="mb-12 text-center">
            <h2 className="text-3xl font-black tracking-[0.3em] text-white uppercase drop-shadow-[0_0_20px_rgba(255,255,255,0.3)]">官方認證業者名錄</h2>
            <div className="w-16 h-1.5 bg-amber-500 mx-auto mt-6 rounded-full shadow-[0_0_15px_rgba(245,158,11,0.5)]"></div>
        </div>

        {/* 四大不限區域房型分類區 (獲利矩陣排版) */}
        <div className="grid grid-cols-2 gap-4 md:gap-8 relative z-10 items-start">
          
          {/* Column 1: 兩人房 (左 5) */}
          <div className="flex flex-col gap-3">
             <div className="bg-[#1e1b4b] border-2 border-indigo-500 rounded-xl py-2 px-3 text-center shadow-[0_0_15px_rgba(99,102,241,0.5)] mb-2">
                 <span className="text-white font-black tracking-widest text-sm md:text-base">💎 溫馨兩人房</span>
             </div>
             {top2Person.map((item, idx) => (
               <div 
                 key={item.id + idx}
                 onClick={() => setSelectedVendor(item)}
                 className="bg-black/80 backdrop-blur-xl border border-indigo-500/50 hover:border-indigo-400 rounded-xl p-0 flex flex-col justify-between cursor-pointer transition-all hover:scale-[1.02] shadow-[0_0_10px_rgba(99,102,241,0.3)] hover:shadow-[0_0_20px_rgba(99,102,241,0.6)] overflow-hidden"
               >
                 {/* 照片與區域標籤 */}
                 <div className="h-28 md:h-36 bg-slate-800 relative">
                    <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                    {/* 區域橢圓標籤 */}
                    <div className="absolute top-2 left-2 bg-black/50 backdrop-blur-md px-3 py-1 rounded-full border border-white/20">
                       <span className="text-white text-[10px] md:text-xs font-black tracking-widest uppercase">{item.region}</span>
                    </div>
                 </div>
                 <div className="p-3">
                   <h5 className="font-black text-white text-xs md:text-sm truncate mb-2">{item.name}</h5>
                   <span className="text-indigo-400 font-black text-[10px] md:text-sm">NT$ {item.price?.toLocaleString()}</span>
                 </div>
               </div>
             ))}
          </div>

          {/* Column 2: 包棟民宿 (右 5) */}
          <div className="flex flex-col gap-3">
             <div className="bg-[#3b0764] border-2 border-fuchsia-500 rounded-xl py-2 px-3 text-center shadow-[0_0_15px_rgba(217,70,239,0.5)] mb-2">
                 <span className="text-white font-black tracking-widest text-sm md:text-base">👑 尊榮包棟</span>
             </div>
             {topWhole.map((item, idx) => (
               <div 
                 key={item.id + idx}
                 onClick={() => setSelectedVendor(item)}
                 className="bg-black/80 backdrop-blur-xl border border-fuchsia-500/50 hover:border-fuchsia-400 rounded-xl p-0 flex flex-col justify-between cursor-pointer transition-all hover:scale-[1.02] shadow-[0_0_10px_rgba(217,70,239,0.3)] hover:shadow-[0_0_20px_rgba(217,70,239,0.6)] overflow-hidden"
               >
                 <div className="h-28 md:h-36 bg-slate-800 relative">
                    <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                    <div className="absolute top-2 left-2 bg-black/50 backdrop-blur-md px-3 py-1 rounded-full border border-white/20">
                       <span className="text-white text-[10px] md:text-xs font-black tracking-widest uppercase">{item.region}</span>
                    </div>
                 </div>
                 <div className="p-3">
                   <h5 className="font-black text-white text-xs md:text-sm truncate mb-2">{item.name}</h5>
                   <span className="text-fuchsia-400 font-black text-[10px] md:text-sm">NT$ {item.price?.toLocaleString()}</span>
                 </div>
               </div>
             ))}
          </div>

          {/* Column 3: 四人房 (Top 5) */}
          <div className="flex flex-col gap-3">
             <div className="bg-[#064e3b] border-2 border-emerald-500 rounded-xl py-2 px-3 text-center shadow-[0_0_15px_rgba(16,185,129,0.5)] mb-2">
                 <span className="text-white font-black tracking-widest text-sm md:text-base">🌿 舒適四人房</span>
             </div>
             {top4Person.map((item, idx) => (
               <div 
                 key={item.id + idx}
                 onClick={() => setSelectedVendor(item)}
                 className="bg-black/80 backdrop-blur-xl border border-emerald-500/50 hover:border-emerald-400 rounded-xl p-0 flex flex-col justify-between cursor-pointer transition-all hover:scale-[1.02] shadow-[0_0_10px_rgba(16,185,129,0.3)] hover:shadow-[0_0_20px_rgba(16,185,129,0.6)] overflow-hidden"
               >
                 <div className="h-28 md:h-36 bg-slate-800 relative">
                    <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                    <div className="absolute top-2 left-2 bg-black/50 backdrop-blur-md px-3 py-1 rounded-full border border-white/20">
                       <span className="text-white text-[10px] md:text-xs font-black tracking-widest uppercase">{item.region}</span>
                    </div>
                 </div>
                 <div className="p-3">
                   <h5 className="font-black text-white text-xs md:text-sm truncate mb-2">{item.name}</h5>
                   <span className="text-emerald-400 font-black text-[10px] md:text-sm">NT$ {item.price?.toLocaleString()}</span>
                 </div>
               </div>
             ))}
          </div>

          {/* Column 4: 特色民宿 (Top 5) */}
          <div className="flex flex-col gap-3">
             <div className="bg-[#450a0a] border-2 border-rose-500 rounded-xl py-2 px-3 text-center shadow-[0_0_15px_rgba(244,63,94,0.5)] mb-2">
                 <span className="text-white font-black tracking-widest text-sm md:text-base">✨ 特色民宿</span>
             </div>
             {topSpecial.map((item, idx) => (
               <div 
                 key={item.id + idx}
                 onClick={() => setSelectedVendor(item)}
                 className="bg-black/80 backdrop-blur-xl border border-rose-500/50 hover:border-rose-400 rounded-xl p-3 md:p-4 flex flex-col justify-between cursor-pointer transition-all hover:scale-[1.02] shadow-[0_0_10px_rgba(244,63,94,0.3)] hover:shadow-[0_0_20px_rgba(244,63,94,0.6)]"
               >
                 <h5 className="font-black text-white text-xs md:text-sm truncate mb-2">{item.name}</h5>
                 <span className="text-rose-400 font-black text-[10px] md:text-sm">NT$ {item.price.toLocaleString()}</span>
               </div>
             ))}
          </div>

        </div>
      </main>

      {/* 互動視窗：適中尺寸 Moderate Vendor Modal */}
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
              className="relative w-full max-w-6xl bg-[#0f172a] border border-white/10 rounded-[3rem] overflow-hidden shadow-2xl flex flex-col lg:flex-row min-h-[700px] h-[90vh]"
            >
              {/* Left Column: Media & Core Info (Scrollable) */}
              <div className="flex-1 overflow-y-auto flex flex-col border-r border-white/5 bg-slate-950/30">
                {/* 1. Top Section: Big Photo Carousel (房型照) */}
                <div className="relative aspect-video lg:h-[400px] bg-slate-900 shrink-0">
                  <AnimatePresence mode="wait">
                    <motion.img 
                      key={selectedVendor.imageUrl}
                      src={selectedVendor.photos?.[0] || selectedVendor.imageUrl} 
                      className="w-full h-full object-cover"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    />
                  </AnimatePresence>
                  
                  {/* Arrows Indicator (Visual only for now or simple logic) */}
                  {(selectedVendor.photos?.length || 0) > 1 && (
                    <div className="absolute inset-0 flex items-center justify-between px-6 pointer-events-none">
                       <div className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white/50 pointer-events-auto cursor-pointer hover:bg-black/60 transition-all border border-white/10">
                         <ArrowRight size={24} className="rotate-180" />
                       </div>
                       <div className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white/50 pointer-events-auto cursor-pointer hover:bg-black/60 transition-all border border-white/10">
                         <ArrowRight size={24} />
                       </div>
                    </div>
                  )}

                  {/* Top-Left Banner: Town/Region */}
                  <div className="absolute top-8 left-0 z-20">
                    <div className="bg-gradient-to-r from-amber-500 to-amber-600 text-black px-8 py-3 rounded-r-full font-black text-sm tracking-[0.2em] shadow-2xl flex items-center gap-3">
                      <MapPin size={16} /> 宜蘭 · {selectedVendor.region || '全境探索'}
                    </div>
                  </div>
                </div>

                {/* 2. Middle & Bottom Information Blocks */}
                <div className="p-8 lg:p-12 space-y-12">
                   {/* Room Info Block */}
                   <div>
                     <div className="flex items-center gap-4 mb-4">
                        <span className="bg-[#39FF14]/10 text-[#39FF14] text-[10px] font-black px-3 py-1 rounded-full border border-[#39FF14]/20 uppercase tracking-widest leading-none">Official Partner</span>
                        <h3 className="text-4xl font-black tracking-tighter text-white">{selectedVendor.name}</h3>
                     </div>
                     <p className="text-slate-400 leading-relaxed text-sm lg:text-base border-l-2 border-amber-500/50 pl-6 italic">
                       {selectedVendor.detailedDescription || selectedVendor.description || "這是一家由 YilanStay 官方認證的合作業者。我們致力於為您提供最優質、最有溫度的宜蘭住宿體驗。"}
                     </p>
                   </div>

                   {/* Grid Section: Facilities (Left) & Pricing (Right) */}
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-start">
                      {/* Bottom-Left: Facilities (方形打勾框效果) */}
                      <div className="bg-white/5 p-8 rounded-3xl border border-white/10">
                         <h4 className="text-xs font-black text-amber-500 uppercase tracking-[0.3em] mb-8 border-b border-white/5 pb-4">旅宿設施與特色服務</h4>
                         <div className="grid grid-cols-2 gap-4">
                            {[
                              { id: 'wifi', label: 'WIFI', icon: '📶' },
                              { id: 'parking', label: '停車場', icon: '🅿️' },
                              { id: 'refrigerator', label: '公用冰箱', icon: '🧊' },
                              { id: 'coffee', label: '咖啡設施', icon: '☕' },
                              { id: 'diningArea', label: '用餐區', icon: '🍽️' },
                              { id: 'kitchen', label: '公用廚房', icon: '🍳' },
                              { id: 'toiletries', label: '盥洗用具', icon: '🪥' },
                              { id: 'shuttleService', label: '接駁服務', icon: '🚐' }
                            ].map(item => (
                              <div key={item.id} className="flex items-center gap-3">
                                 <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${(selectedVendor as any)[item.id] ? 'bg-amber-500 border-amber-500' : 'border-white/20'}`}>
                                    {(selectedVendor as any)[item.id] && <div className="text-[10px] text-black font-black leading-none">✓</div>}
                                 </div>
                                 <span className={`text-[11px] font-bold ${(selectedVendor as any)[item.id] ? 'text-white' : 'text-zinc-600'}`}>{item.label}</span>
                              </div>
                            ))}
                         </div>
                         <p className="mt-8 text-[9px] text-zinc-500 font-bold leading-relaxed border-t border-white/5 pt-4">
                            ※ 依現行法規，旅宿業者得不提供一次性盥洗用具。建議自備以響應環保，部分業者現場仍可詢問。
                         </p>
                      </div>

                      {/* Bottom-Right: Pricing & Booking */}
                      <div className="space-y-6">
                         <div className="bg-black/40 border border-white/10 rounded-3xl p-8 shadow-inner">
                            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-6 border-b border-white/5 pb-4">當旬訂房行情</h4>
                            
                            <div className="space-y-6">
                               <div className="flex justify-between items-center bg-emerald-500/5 p-4 rounded-2xl border border-emerald-500/20">
                                  <span className="text-emerald-400 text-xs font-black tracking-widest">平日房價 (中/低)</span>
                                  <span className="text-white text-xl font-black">NT$ {(selectedVendor.weekdayPrice || selectedVendor.price || 0).toLocaleString()}</span>
                               </div>
                               <div className="flex justify-between items-center bg-rose-500/5 p-4 rounded-2xl border border-rose-500/20">
                                  <span className="text-rose-400 text-xs font-black tracking-widest">假日房價 (烈/高)</span>
                                  <span className="text-white text-xl font-black">NT$ {(selectedVendor.weekendPrice || Math.floor((selectedVendor.price || 0) * 1.3)).toLocaleString()}</span>
                               </div>
                            </div>

                            <div className="mt-8 pt-6 border-t border-white/5">
                               <div className="flex justify-between items-end mb-8">
                                  <div className="flex flex-col">
                                     <span className="text-[10px] text-amber-500 font-bold uppercase tracking-widest">立即預付 10% 訂金</span>
                                     <span className="text-2xl font-black text-amber-500">NT$ {((selectedVendor.weekdayPrice || selectedVendor.price || 0) * 0.1).toLocaleString()} <span className="text-xs">起</span></span>
                                  </div>
                                  {isDateSelected && <span className="text-[10px] text-zinc-500 font-black px-3 py-1 bg-white/5 rounded-full border border-white/10">{selectedDate} ~ {checkOutDate}</span>}
                               </div>

                               <button 
                                 disabled={!isDateSelected}
                                 onClick={() => {
                                   const amount = (selectedVendor.weekdayPrice || selectedVendor.price) * (nightsCount || 1) * 0.1;
                                   window.location.href = `/pay?merchant_id=${selectedVendor.id}&amount=${amount}&ref=A001&name=${encodeURIComponent(selectedVendor.name)}&nights=${nightsCount}&checkin=${selectedDate}`;
                                 }}
                                 className={`w-full py-5 rounded-[1.5rem] font-black text-base uppercase tracking-[0.3em] shadow-2xl transition-all active:scale-95 flex items-center justify-center gap-3 ${
                                   isDateSelected 
                                     ? 'bg-amber-500 text-black hover:bg-amber-400 hover:shadow-amber-500/20' 
                                     : 'bg-zinc-800 text-zinc-600 cursor-not-allowed grayscale'
                                 }`}
                               >
                                 <CreditCard size={20} />
                                 {isDateSelected ? "確認訂房並付訂" : "請從主頁挑選日期"}
                               </button>
                            </div>
                         </div>
                      </div>
                   </div>
                </div>
              </div>

              {/* Right Column: Chat Sidebar */}
              <div className="w-full lg:w-[420px] bg-[#020617] border-l border-white/5 p-10 flex flex-col relative shrink-0">
                <div className="flex items-center justify-between mb-8">
                   <div className="flex items-center gap-3">
                      <MessageCircle size={20} className="text-[#39FF14] animate-pulse" />
                      <span className="text-xs font-black text-white tracking-[0.2em] uppercase">與業者即時對話</span>
                   </div>
                   <button onClick={() => setSelectedVendor(null)} className="p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors">
                      <X size={20} className="text-white/40 hover:text-white" />
                   </button>
                </div>

                <div className="flex-1 min-h-[300px] mb-8 relative rounded-3xl overflow-hidden border border-white/5 shadow-inner">
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-950/20 to-slate-950/40 pointer-events-none" />
                  <ChatWindow 
                    currentUser={user ? { uid: user.uid, name: user.displayName || '旅客' } : { uid: 'guest', name: '預約旅客' }}
                    targetUser={{ uid: selectedVendor.id, name: selectedVendor.name }}
                    roomId={`v_t_${selectedVendor.id}_${user?.uid || 'guest'}`}
                    type="vendor-traveler"
                  />
                </div>

                <div className="pt-4 border-t border-white/5">
                   <button 
                     onClick={() => setSelectedVendor(null)}
                     className="text-[10px] font-black text-zinc-600 hover:text-white transition-all uppercase tracking-[0.5em] w-full text-center py-2"
                   >
                     Close Window 關閉詳情
                   </button>
                </div>
              </div>
            </motion.div>

          </div>
        )}
      </AnimatePresence>
      {/* 志鴻兄，我在這裡幫您加了一個超級明顯的後台入口 */}
      <footer className="relative z-10 py-20 bg-slate-950 border-t-8 border-amber-500">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-3 px-6 py-2 bg-amber-500/10 border border-amber-500/30 rounded-full mb-8">
            <ShieldCheck className="text-amber-500" size={16} />
            <span className="text-amber-500 text-xs font-black tracking-widest uppercase">宜蘭民宿旗艦平台 2.0 官方聯絡網</span>
          </div>
          
          <h3 className="text-4xl font-black text-white mb-6 tracking-tighter">
            想加入我們的 <span className="text-amber-500">旗艦行列</span> 嗎？
          </h3>
          
          <div className="flex flex-col md:flex-row items-center justify-center gap-6 mt-12">
            <button 
              onClick={() => navigate('/merchant')}
              className="px-10 py-5 bg-white text-slate-950 font-black rounded-2xl hover:bg-amber-500 transition-all shadow-2xl flex items-center gap-3 text-lg"
            >
              <LogIn size={24} /> 業者管理入口
            </button>
            <button 
              onClick={() => navigate('/admin')}
              className="px-10 py-5 bg-slate-900 text-amber-500 border-2 border-amber-500/30 font-black rounded-2xl hover:bg-slate-800 transition-all flex items-center gap-3 text-lg"
            >
              <ShieldCheck size={24} /> 總部控制中心
            </button>
          </div>
          
          <p className="mt-12 text-white/30 text-xs font-bold font-mono uppercase tracking-[0.3em]">
             &copy; 2026 YilanStay Flagship Platform. All Rights Reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Home;
