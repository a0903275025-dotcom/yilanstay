import React from 'react';
import { motion } from 'framer-motion';
import { 
  Sparkles, 
  Award, 
  CheckCircle2, 
  ShieldCheck, 
  MapPin, 
  ArrowRight,
  Building2,
  Zap
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { BAndB } from '../types';
import { OFFICIAL_URL } from '../constants';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface BBCardProps {
  listing: BAndB;
  onBook: (l: BAndB) => void;
  onDetail?: (l: BAndB) => void;
  recommendId?: string | null;
  compact?: boolean;
}

const BBCard = ({ listing, onBook, onDetail, recommendId, compact = false }: BBCardProps) => {
  if (!listing) return null;
  const isShadow = !listing.isLegal;
  
  return (
    <motion.div 
      whileHover={{ y: -8 }} 
      onClick={() => onDetail?.(listing)}
      className="relative group bg-black rounded-[2rem] overflow-hidden transition-all duration-500 hover:shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/5 flex flex-col h-full cursor-pointer"
    >
      {/* Image Section */}
      <div className={cn("relative overflow-hidden bg-zinc-900 shrink-0", compact ? "h-40" : "h-64")}>
        <img 
          src={listing.imageUrl || listing.photos?.[0] || `https://picsum.photos/seed/${listing.id}/800/600`} 
          alt={listing.name || 'BnB'} 
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
          referrerPolicy="no-referrer" 
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.src = `https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&q=80&w=800`;
          }}
        />

        <div className="absolute top-4 left-4 z-20 flex flex-col gap-2">
           {recommendId === listing.id && (
              <div className="px-3 py-1 rounded-full bg-[#003366] text-white text-[10px] font-black shadow-lg border border-white/20 flex items-center gap-1">
                <Sparkles size={12} className="text-amber-400" /> AI 最推薦
              </div>
           )}
           {listing.region === '五結鄉' && listing.isLegal && (
              <div className="px-3 py-1.5 rounded-xl bg-[#39FF14]/20 backdrop-blur-md text-[#39FF14] text-[10px] font-black border border-[#39FF14]/40 shadow-[0_0_15px_rgba(57,255,20,0.3)] flex items-center gap-1.5 animate-pulse">
                 <Zap size={12} /> ApexAds 領航夥伴
              </div>
           )}
           {listing.isLegal && (
              <div className="px-3 py-1.5 rounded-xl bg-amber-500/20 backdrop-blur-md text-amber-400 text-[10px] font-black border border-amber-500/40 shadow-[0_0_15px_rgba(251,191,36,0.3)] flex items-center gap-1.5">
                 <ShieldCheck size={12} /> 宜蘭 · 12行政區 (旗艦)
              </div>
           )}
        </div>
        {!compact && (
          <div className="absolute bottom-4 right-4 bg-black/80 backdrop-blur-md text-white px-4 py-1.5 rounded-full text-sm font-black">
            NT$ {(listing.price || 0).toLocaleString()} / 晚
          </div>
        )}
      </div>
      {/* Content Section */}
        <div className={cn("flex flex-col bg-black relative", compact ? "p-4 h-40" : "p-8 flex-grow")}>
          {/* 志鴻兄靈魂推薦 (Soul Endorsement) */}
          {listing.roomDetails?.some(r => r.admin_weight && r.admin_weight >= 8) && (
             <div className="absolute -top-12 left-0 right-0 px-8 py-4 bg-gradient-to-r from-amber-600/90 to-amber-900/90 backdrop-blur-xl border-y border-amber-500/30 text-white z-10 shadow-2xl">
                <p className="text-[10px] font-black text-amber-200 uppercase tracking-[0.2em] mb-1 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" /> 宜蘭領航員志鴻兄 · 在地點評
                </p>
                <p className="text-xs font-bold italic leading-relaxed opacity-90">
                  「這間的{listing.roomDetails.find(r => r.admin_weight && r.admin_weight >= 8)?.type}我親自去試過，{listing.lowestPriceGuaranteed ? '老闆阿莎力給本站最低價' : '氛圍很有靈魂'}，絕對不是那種死板板的廣告。來宜蘭，住這間就對了。」
                </p>
             </div>
          )}
          
          <div className="flex justify-between items-start mb-2">
          <h3 className={cn("font-black text-white group-hover:text-emerald-400 transition-colors leading-tight", compact ? "text-sm line-clamp-1" : "text-2xl")}>
            {listing.name}
          </h3>
        </div>
        
        <div className={cn("flex items-center text-zinc-400 font-medium", compact ? "text-[10px] mb-4" : "text-sm mb-8")}>
          <MapPin size={compact ? 10 : 14} className="mr-1.5 text-zinc-500" />
          <span className="truncate">{listing.address || "宜蘭縣..."}</span>
        </div>

        <div className={cn("mt-auto flex items-center justify-between", compact ? "pt-2 border-t border-white/5" : "pt-6 border-t border-white/5")}>
          <div className="flex flex-col">
            <span className={cn("text-zinc-500 font-bold uppercase tracking-widest", compact ? "text-[8px] mb-0.5" : "text-[10px] mb-1")}>
              {compact ? `NT$${listing.price}` : '平台收一成訂約金'}
            </span>
            {!compact && <span className="text-[10px] font-bold text-zinc-600">掃碼預約</span>}
          </div>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              if (isShadow) {
                const confirmed = window.confirm("此業者未合法登記，本平台不提供此服務。是否確定要轉介至外部資訊頁面？");
                if (confirmed) {
                  window.open(OFFICIAL_URL, '_blank');
                }
              } else {
                onBook(listing);
              }
            }}
            className={cn(
              "bg-white hover:bg-zinc-200 text-black font-black transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2",
              compact ? "px-3 py-1.5 rounded-lg text-[9px]" : "px-8 py-3 rounded-2xl text-sm"
            )}
          >
            {isShadow ? '轉介' : (compact ? '訂房' : '立即訂房')} <ArrowRight size={compact ? 10 : 16} />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default BBCard;
