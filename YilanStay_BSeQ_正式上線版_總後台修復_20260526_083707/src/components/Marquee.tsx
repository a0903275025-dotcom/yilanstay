import React from "react";

const MARQUEE_ITEMS = [
  "深度體驗蘭陽美景",
  "每一間房源均經過人工審核",
  "宜蘭旅遊首選 YilanStay",
  "全境連線中... 影子管家已就緒",
  "誠信媒介・安心訂房",
  "宜蘭最大合法民宿媒介平台",
  "影子管家 24H 全天候守護",
  "平台專屬包棟",
  "特色風格展示",
  "兩人房精選",
];

const Marquee: React.FC = () => {
  const text = MARQUEE_ITEMS.join("  ⚡  ");

  return (
    <div className="w-full h-7 bg-[#020617] border-b border-cyan-400/30 overflow-hidden whitespace-nowrap flex items-center">
      <div className="animate-marquee inline-block text-[#ff2d55] text-[13px] md:text-sm font-black tracking-[0.18em] uppercase">
        {text}
        <span className="text-orange-400 px-3">⚡</span>
        {text}
        <span className="text-orange-400 px-3">⚡</span>
        {text}
      </div>
    </div>
  );
};

export default Marquee;
