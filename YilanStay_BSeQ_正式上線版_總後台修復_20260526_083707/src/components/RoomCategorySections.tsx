import React from "react";
import { ArrowRight, Sparkles, Star } from "lucide-react";
import { motion } from "framer-motion";
import { BAndB } from "../types";

type Props = {
  demoListings: BAndB[];
  onSelect: (listing: BAndB) => void;
};

const RoomCategorySections: React.FC<Props> = ({ demoListings, onSelect }) => {
  return (
    <div className="w-full bg-slate-950/50 backdrop-blur-3xl border-2 border-cyan-400/20 rounded-[3rem] p-8 md:p-12 overflow-hidden relative group">
      <div className="absolute -top-24 -right-24 w-64 h-64 bg-cyan-400/10 rounded-full blur-[100px] group-hover:bg-cyan-400/20 transition-all duration-1000" />
      <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-purple-500/10 rounded-full blur-[100px] group-hover:bg-purple-500/20 transition-all duration-1000" />

      <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8 mb-12">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cyan-400/10 border border-cyan-400/30">
            <Sparkles size={16} className="text-cyan-400 animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-cyan-300">
              YilanStay Official Showroom
            </span>
          </div>

          <h2 className="text-4xl md:text-5xl font-black text-white tracking-tighter">
            旗艦級
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
              示範空間
            </span>
          </h2>

          <p className="text-slate-400 font-bold max-w-xl">
            探索平台設計美學。此區展示之業者均為 YilanStay 深度合作夥伴，提供最極致的宜蘭待客體驗。
          </p>
        </div>

        <button className="px-8 py-4 bg-white/5 border border-white/10 rounded-2xl text-white font-black hover:bg-white/10 transition-all flex items-center gap-3 group/btn">
          查看所有認證業者
          <ArrowRight size={20} className="group-hover/btn:translate-x-2 transition-transform" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
        {demoListings.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            onClick={() => onSelect(item)}
            className="group/card cursor-pointer"
          >
            <div className="relative aspect-[4/5] rounded-[2rem] overflow-hidden border border-white/10 shadow-2xl">
              <img
                src={item.imageUrl}
                alt={item.name}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover/card:scale-110"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />

              <div className="absolute top-4 right-4 bg-black/50 backdrop-blur-md border border-white/10 px-3 py-1 rounded-full flex items-center gap-1">
                <Star size={12} className="text-amber-400 fill-amber-400" />
                <span className="text-[10px] font-black text-white">4.9</span>
              </div>

              <div className="absolute bottom-0 left-0 right-0 p-6 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-[#39FF14] shadow-[0_0_10px_#39FF14]" />
                  <span className="text-[10px] font-black text-cyan-400 uppercase tracking-widest">
                    {item.category}
                  </span>
                </div>

                <h3 className="text-xl font-black text-white leading-tight">
                  {item.name}
                </h3>

                <div className="pt-2 flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-400">
                    NT$ {(item.price || 0).toLocaleString()}{" "}
                    <span className="text-[10px] opacity-50">/ 晚</span>
                  </span>

                  <div className="w-8 h-8 rounded-full bg-cyan-400 flex items-center justify-center text-black opacity-0 group-hover/card:opacity-100 transition-opacity translate-y-4 group-hover/card:translate-y-0 duration-300">
                    <ArrowRight size={16} />
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default RoomCategorySections;
