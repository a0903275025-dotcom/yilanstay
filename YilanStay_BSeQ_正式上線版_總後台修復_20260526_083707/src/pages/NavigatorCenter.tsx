import React from "react";
import DigitalCard from "../components/DigitalCard";
import { motion } from "framer-motion";
import {
  Users,
  TrendingUp,
  Award,
  ArrowRight,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

const NavigatorCenter: React.FC = () => {
  return (
    <div className="min-h-screen bg-zinc-950 text-white font-sans overflow-x-hidden">
      {/* 英雄區佈局 */}
      <div className="max-w-7xl mx-auto px-6 pt-32 pb-20 grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
        {/* 左側：戰略價值 */}
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-10"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-pink-500/10 border border-pink-500/30 text-pink-400 text-xs font-bold uppercase tracking-widest">
            <Award size={14} /> 宜蘭民宿領航員計畫
          </div>

          <h1 className="text-5xl md:text-7xl font-black tracking-tighter leading-none">
            把您的影響力
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-blue-600">
              轉化為收益
            </span>
          </h1>

          <p className="text-zinc-400 text-lg md:text-xl leading-relaxed max-w-xl italic">
            「宜蘭是個有溫度的好名聲。我們提供最先端的人工智慧系統，幫您輕鬆對接優質客源，守護家鄉民宿的榮光。」
          </p>

          <div className="grid grid-cols-2 gap-6 pt-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-zinc-900 flex items-center justify-center text-emerald-400 shrink-0">
                <TrendingUp size={24} />
              </div>
              <div>
                <h4 className="font-bold mb-1 text-white">精準分潤</h4>
                <p className="text-xs text-zinc-500">
                  每一筆經由您的推薦成交的預約，利潤即時入帳。
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-zinc-900 flex items-center justify-center text-blue-400 shrink-0">
                <ShieldCheck size={24} />
              </div>
              <div>
                <h4 className="font-bold mb-1 text-white">AI 防護認證</h4>
                <p className="text-xs text-zinc-500">
                  官方 AI Sentinel 認證合作夥伴，建立無可取代的信任感。
                </p>
              </div>
            </div>
          </div>

          <div className="pt-10">
            <button className="px-8 py-5 bg-gradient-to-r from-pink-500 to-rose-600 rounded-[2rem] font-bold text-lg hover:shadow-[0_0_30px_rgba(255,20,147,0.3)] transition-all flex items-center gap-4 group">
              立即認領我的專屬名片{" "}
              <ArrowRight className="group-hover:translate-x-2 transition-transform" />
            </button>
          </div>
        </motion.div>

        {/* 右側：名片展示預覽 */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative flex justify-center"
        >
          {/* 裝飾背光 */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-blue-600/10 blur-[120px] rounded-full pointer-events-none" />

          <div className="relative z-10">
            <DigitalCard name="志鴻兄" id="ZH_001" role="宜蘭資深在地導覽" />
            {/* 提示引導 */}
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="absolute -right-6 top-1/4 bg-zinc-900/80 backdrop-blur-md border border-white/10 p-4 rounded-2xl shadow-2xl max-w-[120px] text-center"
            >
              <Smartphone size={20} className="mx-auto mb-2 text-pink-500" />
              <p className="text-[10px] font-bold text-zinc-400">
                一鍵分享到 LINE 即可開始傳播
              </p>
            </motion.div>
          </div>
        </motion.div>
      </div>

      {/* 底部裝飾 */}
      <div className="py-20 text-center opacity-30">
        <div className="flex justify-center gap-20 items-center grayscale">
          <span className="text-sm font-black uppercase tracking-[0.5em]">
            Trust
          </span>
          <span className="text-sm font-black uppercase tracking-[0.5em]">
            Value
          </span>
          <span className="text-sm font-black uppercase tracking-[0.5em]">
            Yilan
          </span>
        </div>
      </div>
    </div>
  );
};

export default NavigatorCenter;
