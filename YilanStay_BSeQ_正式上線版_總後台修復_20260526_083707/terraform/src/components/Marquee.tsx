import React, { useState, useEffect, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { motion, AnimatePresence } from 'framer-motion';

const Marquee: React.FC = () => {
  const { vendors, bandbs } = useAppContext();
  const [currentMessage, setCurrentMessage] = useState('宜蘭全境 1500+ 家合法業者資訊連線中... 🌿 誠信媒合，安心訂房');
  const [isFlash, setIsFlash] = useState(false);
  const [scrollingVendors, setScrollingVendors] = useState<string[]>([]);

  // 統帥指令：動態聚合業者數據，優先取用已認領且帶有廣播內容的業者
  const bnbList = useMemo(() => {
    // 從現有的經緯度名單中篩選出品質較高或已認領者
    const realListings = bandbs.map(b => ({
      name: b.name,
      rating: b.rating || 4.5,
      is_premium_ad: b.isAdPriority || b.isClaimed,
      ad_message: b.marketing_title || "宜蘭精選業者，頂級住宿體驗",
      on_marquee: true
    }));

    // 合併業者席位數據
    const vendorItems = vendors.filter(v => v.isActive).map(v => ({
      name: v.name,
      rating: 5.0,
      is_premium_ad: true,
      ad_message: v.description || "總部認證精品席位",
      on_marquee: true
    }));

    return [...vendorItems, ...realListings];
  }, [vendors, bandbs]);

  // 【統帥指令】精選 10 席過濾邏輯
  const eliteTen = useMemo(() => {
    return bnbList
      .filter((bnb: any) => bnb.on_marquee === true && (bnb.rating || 0) >= 4.2)
      .sort((a: any, b: any) => (b.rating || 0) - (a.rating || 0))
      .slice(0, 10); // 鎖死 10 席，多一席都不行
  }, [bnbList]);

  // 產生滾動窗口 (僅限精英 10 席或備援業者)
  useEffect(() => {
    const listToScroll = eliteTen.length > 0 ? eliteTen : bnbList.slice(0, 10);
    const names = listToScroll.map((b: any) => b.name);
    setScrollingVendors(names);
  }, [eliteTen, bnbList]);

  const generateFlashMessage = () => {
    const premiumAds = bnbList.filter((b: any) => b.is_premium_ad);
    const usePremium = premiumAds.length > 0 && Math.random() < 0.7;

    if (usePremium) {
      const ad = premiumAds[Math.floor(Math.random() * premiumAds.length)] as any;
      return `💎 [VIP 業者] ${ad.name} 📍 [最新廣播] ${ad.ad_message || '統帥精選，優質首選！'}`;
    }

    const randomBNB = bnbList[Math.floor(Math.random() * bnbList.length)] as any;
    const randomNum = Math.floor(Math.random() * 23) + 1;
    const memberID = randomNum < 10 ? `0${randomNum}` : randomNum;
    return `💎 [VIP 業者] ${randomBNB.name} 📍 [最新預約] 專員 ,A${memberID}, 完成支付！`;
  };

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    const startSteadyMarquee = () => {
      const randomInterval = Math.floor(Math.random() * (120000 - 60000 + 1)) + 60000;

      timeoutId = setTimeout(() => {
        const flashMsg = generateFlashMessage();
        setCurrentMessage(flashMsg);
        setIsFlash(true);

        setTimeout(() => {
          setIsFlash(false);
          startSteadyMarquee();
        }, 10000);
      }, randomInterval);
    };

    startSteadyMarquee();
    return () => clearTimeout(timeoutId);
  }, [bnbList]);

  return (
    <div className="top-marquee relative overflow-hidden z-[9999]">
      {/* 1500+ 業者背景滾動流 (bnb-carousel) */}
      {!isFlash && (
        <div className="absolute inset-0 bnb-carousel opacity-10 pointer-events-none">
          {[...scrollingVendors, ...scrollingVendors, ...scrollingVendors].map((name, i) => (
            <span key={i} className="text-[#FF1493] font-black text-lg uppercase tracking-wider mx-14 whitespace-nowrap">
              {name} • CONNECTED •
            </span>
          ))}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-10 flex items-center h-full relative z-10 w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={isFlash ? currentMessage : 'steady'}
            initial={{ x: 100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -100, opacity: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="font-mono font-black tracking-[-0.02em] drop-shadow-[0_0_30px_rgba(255,20,147,0.7)] w-full"
          >
            {isFlash ? (
              <span className="flex items-center gap-4 md:gap-12 w-full">
                <span className="bg-rose-600 text-white animate-pulse px-3 py-1.5 md:px-8 md:py-3 rounded-full text-[10px] md:text-sm font-black shadow-[0_0_40px_rgba(225,29,72,0.8)] whitespace-nowrap">PROFIT RECALL</span>
                <span className="leading-tight text-xs md:text-lg truncate">{currentMessage}</span>
              </span>
            ) : (
               <div className="flex items-center gap-4 md:gap-8 w-full">
                 <span className="bg-[#FF1493] text-white px-3 py-1.5 md:px-6 md:py-2 rounded-full text-[9px] md:text-xs font-black uppercase tracking-widest md:tracking-[0.2em] shadow-[0_0_20px_rgba(255,20,147,0.5)] whitespace-nowrap">Gold Stream</span>
                 <span className="animate-pulse leading-tight text-[10px] md:text-sm lg:text-base truncate text-white/90 tracking-wider">宜蘭優質民宿 · 全境連線中... 💰</span>
               </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      
      <style>{`
        .top-marquee {
            display: flex;
            align-items: center;
            height: 100%;
            width: 100%;
        }

        /* 業者窗口輪播代碼 */
        .bnb-carousel {
            display: flex;
            align-items: center;
            overflow: hidden;
            width: fit-content;
            animation: scroll-fast 40s linear infinite;
        }

        @media (max-width: 767px) {
            .bnb-carousel span {
                font-size: 14px !important;
                margin: 0 10px !important;
            }
        }

        @keyframes scroll-fast {
          0% { transform: translateX(0); }
          100% { transform: translateX(-33.33%); }
        }
      `}</style>
    </div>
  );
};

export default Marquee;
