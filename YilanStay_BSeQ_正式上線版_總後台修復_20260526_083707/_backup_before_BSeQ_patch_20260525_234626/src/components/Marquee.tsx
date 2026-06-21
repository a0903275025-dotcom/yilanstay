import React, { useState, useEffect } from 'react';
import { Zap } from 'lucide-react';

const MARQUEE_ITEMS = [
  '⚡ 影子管家 24H 全天候守護',
  '⚡ 深度體驗蘭陽美景',
  '⚡ 每一間房源均經過人工審核',
  '⚡ 宜蘭旅遊首選 YilanStay',
  '⚡ 全境連線中... 影子管家已就緒',
  '⚡ 誠信媒介．安心訂房',
  '⚡ 宜蘭最大合法民宿媒介平台',
];

const Marquee: React.FC = () => {
  return (
    <div className="relative overflow-hidden w-full h-full flex items-center">
      <div
        className="inline-flex items-center gap-0 whitespace-nowrap"
        style={{
          animation: 'marquee-flagship 28s linear infinite',
        }}
      >
        {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
          <span
            key={i}
            className="text-[10px] md:text-xs font-black tracking-widest text-cyan-300 mx-6 md:mx-10 flex items-center gap-1.5 uppercase"
          >
            <Zap size={10} className="text-cyan-400 shrink-0 inline" />
            {item.replace('⚡ ', '')}
          </span>
        ))}
      </div>

      <style>{`
        @keyframes marquee-flagship {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  );
};

export default Marquee;
