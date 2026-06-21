import { 
  Building2, 
  ShieldCheck, 
  Sparkles,
  MapPin,
  ArrowRight
} from 'lucide-react';
import BBCard from './BBCard';
import { Category, BAndB } from '../types';

export const CategoryGrid = () => {
  const categories = [
    { name: '兩人房', color: 'from-emerald-500/20 to-emerald-500/5', border: 'border-emerald-500/20' },
    { name: '四人房', color: 'from-cyan-500/20 to-cyan-500/5', border: 'border-cyan-500/20' },
    { name: '包棟', color: 'from-violet-500/20 to-violet-500/5', border: 'border-violet-500/20' },
    { name: '特色民宿', color: 'from-amber-500/20 to-amber-500/5', border: 'border-amber-500/20' },
  ];
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
      {categories.map(cat => (
        <div key={cat.name} className="flex flex-col gap-4">
          <button className={`py-4 rounded-xl border border-white/10 bg-gradient-to-br ${cat.color} font-bold text-white`}>{cat.name}</button>
          {[1, 2, 3].map(i => (
            <div key={i} className={`aspect-square rounded-2xl border ${cat.border} bg-zinc-900/40 flex flex-col items-center justify-center text-zinc-600 group hover:border-white/20 transition-all cursor-pointer`}>
              <Building2 size={24} className="opacity-20 group-hover:opacity-50 transition-all" />
              <span className="text-[8px] mt-2 opacity-30">SUITE {i}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};

export const PlatformPolicy = () => (
  <div className="mt-32 mb-20 p-10 rounded-[2.5rem] bg-white border border-zinc-200 relative overflow-hidden text-zinc-800 shadow-xl shadow-zinc-200">
    <div className="absolute top-0 right-0 p-8 opacity-10 text-emerald-500/20"><ShieldCheck size={120} /></div>
    <h2 className="text-3xl font-black mb-8 flex items-center gap-3"><ShieldCheck className="text-emerald-600" /> 平台服務與合約規範</h2>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-12 text-sm text-zinc-600">
      <div className="space-y-4">
        <h3 className="text-emerald-600 font-bold uppercase tracking-wider text-xs">業者加盟優勢</h3>
        <ul className="list-disc pl-4 space-y-2 leading-relaxed">
          <li>免平台費、免租約、免年費、免保管費</li>
          <li>合法業者優先推廣，品質有保障</li>
          <li>AI 智慧媒合系統，精準對接需求</li>
        </ul>
      </div>
      <div className="space-y-4">
        <h3 className="text-cyan-600 font-bold uppercase tracking-wider text-xs">訂單與傭金</h3>
        <p className="font-medium text-zinc-800">合法業者 10% 訂金及手續費</p>
        <p className="text-xs text-zinc-400">消費者支付一成訂金予平台，餘款現場支付予業者。</p>
      </div>
    </div>
  </div>
);

export const Marquee = ({ text }: { text: string }) => (
  <div className="bg-emerald-500/10 border-y border-emerald-500/20 py-2 overflow-hidden whitespace-nowrap">
    <div className="animate-marquee inline-block text-emerald-400 text-sm font-medium">
      {text} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; {text} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; {text}
    </div>
  </div>
);

export const BrandStory = () => (
  <div className="mb-20 text-center max-w-6xl mx-auto px-4 relative">
    <div className="relative p-12 md:p-24 rounded-[4rem] overflow-hidden border border-white/10 shadow-[0_0_80px_-20px_rgba(16,185,129,0.3)]">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0 z-0">
        <img src="/yilan-bg.png" alt="Yilan Landscape" className="w-full h-full object-cover opacity-60 scale-105" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/40 to-black/90"></div>
      </div>
      
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-12 items-center">
        <div className="lg:col-span-2 space-y-10 text-left">
          <div className="space-y-4">
             <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 backdrop-blur-md">
                <span className="text-xl">🌲</span>
                <span className="font-bold tracking-[0.2em] text-xs md:text-sm uppercase">最高宗旨 🌲 Yilan Stay【宜蘭民宿訂房網】</span>
             </div>
             <p className="text-zinc-400 text-xs md:text-sm italic pl-2 border-l-2 border-emerald-500/30">
                本平台負責人 (Google專案人員) 本身也是宜蘭子弟 ~ 出自本心秉持提供業者與旅客一個優良環境
             </p>
          </div>

          <div className="relative pl-6 md:pl-10">
            <span className="absolute -top-10 -left-4 text-9xl text-emerald-500/10 font-serif pointer-events-none">“</span>
            <p className="text-gray-100 text-xl md:text-3xl leading-snug font-bold drop-shadow-2xl">
              「宜蘭，因山海相擁、田野綿延而美；民宿，則是旅人與土地相遇最溫柔的方式。本平台最高宗旨，是為了維護宜蘭名聲、解決民宿亂象，給來宜蘭旅遊的人，帶給他們專屬宜蘭在地有溫度的住宿環境。」
            </p>
          </div>
          
          <p className="text-gray-400 text-lg md:text-xl leading-relaxed italic pl-6 md:pl-10">
            我們誠摯邀請業者一起來維護這個大家都想要的、有溫度、有品質的宜蘭指標！
          </p>
        </div>

        {/* Floating LINE QR Card */}
        <div className="lg:col-span-1 flex flex-col items-center justify-center">
            <a href="https://lin.ee/YGfcZ2C" target="_blank" rel="noreferrer" className="p-6 bg-white/95 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/20 backdrop-blur-md hover:scale-105 transition-all group cursor-pointer w-full max-w-[220px]">
               <div className="aspect-square mb-4 bg-white rounded-2xl p-3 border border-zinc-100 shadow-inner">
                  <img src="/line-qr.png" alt="官方 LINE" className="w-full h-full object-contain" />
               </div>
               <div className="text-center space-y-1">
                  <h4 className="text-black font-black text-lg tracking-tight">官方 LINE 客服</h4>
                  <p className="text-zinc-500 text-[10px] font-bold leading-tight uppercase tracking-wider">
                     點擊或掃描加入<br/>專屬管家諮詢
                  </p>
               </div>
               <div className="mt-4 h-px w-full bg-zinc-100"></div>
               <div className="mt-3 flex items-center justify-center gap-1.5 text-emerald-600 font-black text-[11px]">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                  立即聯繫 Yilan Stay
               </div>
            </a>
        </div>
      </div>
    </div>
  </div>
);
export const ImageMarquee = () => {
  const images = [
    "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&q=80&w=800"
  ];
  
  // Double images for seamless loop
  const displayImages = [...images, ...images];
  
  return (
    <div className="w-full overflow-hidden bg-[#f5f1e6]/50 py-12 border-y border-zinc-200">
      <div className="flex gap-6 animate-marquee cursor-pointer">
        {displayImages.map((src, i) => (
          <div key={i} className="flex-shrink-0 w-64 h-44 rounded-3xl overflow-hidden border-2 border-white shadow-2xl relative group">
            <img 
              src={src} 
              alt={`業者介紹-${i}`} 
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
               <span className="text-white font-black text-[10px] tracking-widest uppercase">Yilan Stay Exclusive</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};


export const ListingMarquee = ({ listings, onBook, onDetail, recommendId }: { listings: BAndB[], onBook: (l: BAndB) => void, onDetail?: (l: BAndB) => void, recommendId?: string | null }) => {
  if (!listings || listings.length === 0) return null;
  
  // DOUBLE the items for a seamless marquee loop
  const displayListings = [...listings, ...listings];
  
  return (
    <div className="w-full overflow-hidden py-10 relative">
      <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-zinc-200 to-transparent"></div>
      <div className="flex w-max gap-4 animate-marquee-extra-slow cursor-pointer">
        {displayListings.map((l, i) => (
          <div key={`${l.id}-${i}`} className="w-[180px] md:w-[220px] flex-shrink-0">
             <BBCard listing={l} onBook={onBook} onDetail={onDetail} recommendId={recommendId} compact={true} />
          </div>
        ))}
      </div>
      <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-zinc-200 to-transparent"></div>
    </div>
  );
};

export const CategoryMarquee = ({ categories }: { categories: Category[] }) => {
  const displayCategories = categories && categories.length > 0 ? categories : [
    { id: '1', name: '兩人房', color: 'emerald', order: 1 },
    { id: '2', name: '四人房', color: 'cyan', order: 2 },
    { id: '3', name: '包棟', color: 'violet', order: 3 },
    { id: '4', name: '特色民宿', color: 'amber', order: 4 }
  ];
  
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {displayCategories.slice(0, 4).map((cat, i) => {
        const colors: Record<string, string> = {
          emerald: 'from-emerald-600/10 to-emerald-600/5 border-emerald-600/20 text-emerald-700 shadow-emerald-600/5',
          cyan: 'from-cyan-600/10 to-cyan-600/5 border-cyan-600/20 text-cyan-700 shadow-cyan-600/5',
          violet: 'from-violet-600/10 to-violet-600/5 border-violet-600/20 text-violet-700 shadow-violet-600/5',
          amber: 'from-amber-600/10 to-amber-600/5 border-amber-600/20 text-amber-700 shadow-amber-600/5'
        };
        const colorStyle = colors[cat.color] || colors.emerald;
        return (
          <button key={cat.id || i} className={`p-8 rounded-[2rem] border bg-gradient-to-br font-black text-lg transition-all hover:scale-105 active:scale-95 shadow-xl ${colorStyle}`}>
            {cat.name}
          </button>
        );
      })}
    </div>
  );
};
