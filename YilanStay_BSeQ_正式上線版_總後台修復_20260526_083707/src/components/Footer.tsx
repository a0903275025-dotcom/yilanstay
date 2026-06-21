import React from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Lock, Building2 } from "lucide-react";

const Footer: React.FC = () => {
  return (
    <footer className="bg-[#050608] text-white border-t border-white/10 pt-20 pb-10 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
          <div className="space-y-8">
            <div>
              <h3 className="text-2xl font-black tracking-widest flex items-center gap-3">
                <span className="w-1 h-10 bg-cyan-400 inline-block" />
                平台宗旨與法規聲明
              </h3>
            </div>

            <div className="text-slate-300 leading-loose text-base space-y-6 max-w-3xl">
              <p>
                本平台對於公平正義有著絕不妥協的鐵血底線：一切行為皆須依照法規執行，
                價格嚴禁高於市面價，凡試圖踐踏誠信、惡意抬價而遭查證屬實的業者，
                我們一律執行最嚴厲的永久停權處分，絕不寬貸任何破壞宜蘭溫度的行為！
              </p>

              <p>
                為了不讓守護宜蘭的正義之聲淪為孤響，我們推行「全民誠信守護計畫」：
                凡協助平台揪出害群之馬、提供違規事證且查證屬實者，我們將致贈三張不限日期的訂房九折券。
                這不是獎賞，而是平台對每一位共同捍衛宜蘭尊嚴的戰友，致上最深沉的謝意。
              </p>
            </div>

            <div className="flex gap-4 text-[11px] font-bold text-slate-500">
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10">
                <ShieldCheck size={13} className="text-cyan-400" />
                合法旅宿認證
              </span>
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10">
                <Lock size={13} className="text-blue-400" />
                交易安全保障
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-10 items-center">
            <div className="space-y-8">
              <h3 className="text-2xl font-black tracking-widest flex items-center gap-3">
                <span className="w-1 h-10 bg-cyan-400 inline-block" />
                聯絡我們
              </h3>

              <div className="space-y-6 text-lg">
                <div>
                  <p className="font-black text-white mb-2">官方信箱：</p>
                  <a className="text-cyan-400 font-black" href="mailto:a0903275025@gmail.com">
                    a0903275025@gmail.com
                  </a>
                </div>

                <div>
                  <p className="font-black text-white mb-2">官方手機：</p>
                  <a className="text-cyan-400 font-black" href="tel:0903275025">
                    0903275025
                  </a>
                </div>

                <div>
                  <p className="font-black text-white mb-2">官方 LINE 客服：</p>
                  <a
                    href="https://lin.ee/YGfcZ2C"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#39FF14] font-black"
                  >
                    點擊此處加入官方 LINE
                  </a>
                  <span className="text-slate-500 text-sm ml-2">（負責人：志鴻）</span>
                </div>
              </div>
            </div>

            <a
              href="https://lin.ee/YGfcZ2C"
              target="_blank"
              rel="noreferrer"
              className="bg-white rounded-2xl p-4 w-[150px] h-[150px] flex items-center justify-center shadow-2xl hover:scale-105 transition-transform"
            >
              <img src="/line-qr.png" alt="官方 LINE QR Code" className="w-full h-full object-contain" />
            </a>
          </div>
        </div>

        <div className="border-t border-white/10 mt-20 pt-10 flex flex-col md:flex-row items-center justify-center gap-10 text-slate-500 text-sm font-bold">
          <Link to="/super_admin_panel" className="hover:text-cyan-400 transition-colors">
            🔐 總部控制中心（網頁管理員專用）
          </Link>
          <Link to="/merchant" className="hover:text-cyan-400 transition-colors">
            🏢 業者登錄入口
          </Link>
        </div>

        <p className="text-center text-[11px] text-slate-600 font-black tracking-[0.2em] mt-8 uppercase">
          © 2026 YILANSTAY 宜蘭民宿訂房網｜負責人：志鴻（個人賣家服務）｜ALL RIGHTS RESERVED.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
