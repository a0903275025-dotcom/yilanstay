import React from 'react';

const Footer = () => {
  return (
    <footer className="bg-pink-100 py-10 px-5 border-t-4 border-pink-500 font-sans mt-10 shadow-[inset_0_10px_20px_rgba(252,165,165,0.2)]">
      <div className="max-w-6xl mx-auto flex flex-wrap justify-between gap-8">
        
        {/* 區塊一：平台宗旨與法規聲明 */}
        <div className="flex-1 min-w-[300px]">
          <h3 className="text-pink-600 text-lg font-bold mb-4">平台宗旨與法規聲明</h3>
          <p className="text-pink-900 leading-relaxed text-sm text-justify">
            <strong>深耕宜蘭，情義領航。</strong><br/>
            YilanStay 宜蘭民宿訂房網致力於推廣宜蘭在地優質合法民宿。我們以服務鄉親為初衷，嚴格遵循《消費者保護法》與民宿法規，全站僅收取 <strong>10% 預約服務費</strong>。我們透過數位技術建立透明、誠信的媒合平台，保障每一位旅客的權益，讓世界看見宜蘭的高品質待客之道。
          </p>
        </div>

        {/* 區塊二：官方 LINE 客服 (統帥指令) */}
        <div className="flex-1 min-w-[300px]">
          <div className="flex flex-col items-center gap-4 p-6 border-2 border-[#D4AF37] rounded-3xl bg-gray-900 shadow-2xl">
            <span className="text-[#D4AF37] font-black text-lg tracking-widest">官方 LINE 客服 (負責人：志鴻)</span>
            
            {/* QR Code 圖片 - 確保路徑正確 */}
            <img
              src="/line-qr.png" 
              alt="YilanStay LINE QR Code"
              className="w-36 h-36 border-4 border-white rounded-2xl shadow-xl hover:scale-105 transition-transform"
              onError={(e) => {
                // 如果找不到，嘗試之前的檔案路徑作為備援
                (e.target as HTMLImageElement).src = "/L_244wxoll_GW.png";
              }}
            />

            <a
              href="https://lin.ee/7W6KO7L9" 
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#00B900] text-white px-8 py-3 rounded-full font-black hover:bg-[#009900] shadow-lg hover:shadow-[0_0_20px_rgba(0,185,0,0.5)] transition-all flex items-center gap-2"
            >
              點擊此處直接加入
            </a>
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">YilanStay Support Tower</p>
          </div>
        </div>

      </div>

      {/* 區塊三：版權宣告與管理員入口 */}
      <div className="text-center mt-10 pt-5 border-t border-gray-200 text-gray-500 text-xs flex flex-col items-center gap-4">
        <div className="flex gap-6 font-black uppercase tracking-widest text-[#D4AF37]">
           <a href="/admin" className="hover:text-pink-600 transition-colors">🔐 總部控制中心 (網頁管理員專用)</a>
           <a href="/merchant" className="hover:text-pink-600 transition-colors">🏢 業者登錄入口</a>
        </div>
        <p>© 2026 YilanStay 宜蘭民宿訂房網 | 負責人：志鴻 (個人賣家服務) | All Rights Reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;
