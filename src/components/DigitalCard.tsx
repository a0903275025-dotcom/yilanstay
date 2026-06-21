import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { OFFICIAL_URL, formatTrackingId } from '../constants';
import { 
  ShieldCheck, 
  Share2, 
  QrCode, 
  MapPin, 
  ExternalLink,
  Sparkles,
  Phone
} from 'lucide-react';

interface DigitalCardProps {
  name: string;
  id: string; // E.g., "ZH_001" or "CAR_08"
  role?: string;
  avatar?: string;
}

const DigitalCard: React.FC<DigitalCardProps> = ({ 
  name = "宜蘭領航員", 
  id = "A001",
  role = "官方白金合作夥伴",
  avatar = "https://images.unsplash.com/photo-1599566150163-29194dcaad36?auto=format&fit=crop&q=80&w=200&h=200"
}) => {
  const [showQr, setShowQr] = useState(false);
  const trackedUrl = `${OFFICIAL_URL}?ref=${formatTrackingId(id)}`;
  
  const handleShare = () => {
    const lineUrl = `https://line.me/R/msg/text/?【宜蘭民宿整合平台】我為您挑選了優質合法民宿，點擊領取專屬預約優惠：${encodeURIComponent(trackedUrl)}`;
    window.open(lineUrl, '_blank');
  };

  return (
    <div className="flex flex-col items-center justify-center p-4">
      {/* 數位名片本體 */}
      <motion.div 
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="relative w-full max-w-[360px] aspect-[16/25] rounded-[3rem] overflow-hidden bg-zinc-950 shadow-2xl border border-white/10 group"
      >
        {/* 背景動畫：呼吸感漸層 */}
        <div className="absolute inset-0 z-0">
          <motion.div 
            animate={{ 
              scale: [1, 1.2, 1],
              opacity: [0.3, 0.5, 0.3],
              rotate: [0, 90, 0]
            }}
            transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
            className="absolute -top-[20%] -right-[20%] w-[80%] h-[50%] bg-[#FF1493]/20 blur-[100px] rounded-full"
          />
          <motion.div 
            animate={{ 
              scale: [1.2, 1, 1.2],
              opacity: [0.2, 0.4, 0.2],
              rotate: [0, -90, 0]
            }}
            transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
            className="absolute -bottom-[10%] -left-[10%] w-[70%] h-[40%] bg-blue-600/20 blur-[100px] rounded-full"
          />
        </div>

        {/* 內容層 */}
        <div className="relative z-10 h-full flex flex-col p-8">
          {/* Header */}
          <div className="flex justify-between items-start mb-10">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold tracking-[0.3em] text-zinc-500 uppercase mb-1">Yilan Stay</span>
              <div className="flex items-center gap-1.5 text-emerald-400">
                <ShieldCheck size={14} />
                <span className="text-[10px] font-black uppercase tracking-widest">AI Sentinel 認證</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center backdrop-blur-md">
              <Sparkles size={18} className="text-pink-500" />
            </div>
          </div>

          {/* Avatar & Name */}
          <div className="flex flex-col items-center text-center mb-8">
            <div className="relative mb-6">
              <div className="w-24 h-24 rounded-[2.5rem] bg-gradient-to-br from-pink-500 to-blue-600 p-[3px] shadow-xl">
                <img 
                  src={avatar} 
                  alt={name}
                  className="w-full h-full rounded-[2.3rem] object-cover border-4 border-zinc-950 shadow-inner" 
                />
              </div>
              <motion.div 
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute -bottom-2 -right-2 bg-emerald-500 text-zinc-950 p-1.5 rounded-xl border-4 border-zinc-950"
              >
                <ShieldCheck size={16} />
              </motion.div>
            </div>
            <h2 className="text-3xl font-black text-white mb-2 tracking-tight">{name}</h2>
            <p className="text-zinc-400 text-sm font-medium tracking-wide">{role}</p>
          </div>

          {/* Stats/Badges */}
          <div className="grid grid-cols-2 gap-3 mb-8">
            <div className="bg-zinc-900/50 p-4 rounded-[1.8rem] border border-white/5 text-center">
              <div className="text-zinc-500 text-[10px] mb-1 font-bold">推薦等級</div>
              <div className="text-white font-black">PLATINUM</div>
            </div>
            <div className="bg-zinc-900/50 p-4 rounded-[1.8rem] border border-white/5 text-center">
              <div className="text-zinc-500 text-[10px] mb-1 font-bold">認證 ID</div>
              <div className="text-emerald-400 font-black">#{id}</div>
            </div>
          </div>

          {/* Slogan */}
          <div className="flex-1 flex flex-col justify-center text-center px-4 mb-8">
             <div className="relative">
                <span className="absolute -top-6 -left-2 text-4xl text-white/5 font-serif italic">"</span>
                <p className="text-gray-300 text-sm leading-relaxed italic">
                   「守護宜蘭有溫度的名聲，為您精選官方認證的優質民宿。」
                </p>
                <span className="absolute -bottom-10 -right-2 text-4xl text-white/5 font-serif italic">"</span>
             </div>
          </div>

          {/* Actions */}
          <div className="space-y-3">
             <motion.button 
               whileHover={{ scale: 1.02 }}
               whileTap={{ scale: 0.98 }}
               onClick={() => setShowQr(!showQr)}
               className="w-full py-4 bg-white text-zinc-950 rounded-[1.5rem] font-bold text-sm flex items-center justify-center gap-2 shadow-lg hover:bg-pink-500 hover:text-white transition-colors"
             >
               <QrCode size={18} />
               顯示我的專屬 QR 碼
             </motion.button>
             
             <motion.button 
               whileHover={{ scale: 1.02 }}
               whileTap={{ scale: 0.98 }}
               onClick={handleShare}
               className="w-full py-4 bg-zinc-900 text-white rounded-[1.5rem] font-bold text-sm flex items-center justify-center gap-2 border border-white/10 hover:border-emerald-500/50 transition-all"
             >
               <Share2 size={18} className="text-emerald-400" />
               分享名片至 LINE
             </motion.button>
          </div>
          
          <div className="mt-6 text-center">
             <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">
                powered by yilanstay.台灣
             </p>
          </div>
        </div>

        {/* QR Code Overlay */}
        <AnimatePresence>
          {showQr && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-zinc-950/90 backdrop-blur-xl flex flex-col items-center justify-center p-10 text-center"
            >
              <div className="bg-white p-6 rounded-[2.5rem] mb-6 shadow-2xl">
                {/* 實際環境應使用 QR Code 組件，此處展示樣式 */}
                <div className="w-40 h-40 bg-zinc-100 flex items-center justify-center border-2 border-zinc-200">
                  <QrCode size={120} className="text-zinc-950" />
                </div>
              </div>
              <h3 className="text-white font-bold mb-2">您的推薦連結</h3>
              <p className="text-zinc-500 text-xs break-all mb-8 max-w-xs">{trackedUrl}</p>
              <button 
                onClick={() => setShowQr(false)}
                className="px-8 py-3 bg-white text-zinc-950 rounded-full font-bold text-xs"
              >
                關閉
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default DigitalCard;
