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
                平台宗旨
              </h3>
            </div>

            <div className="text-slate-300 leading-loose text-base space-y-6 max-w-3xl">
              <p>
                本平台提供安全、透明且符合規範之住宿媒合服務，所有交易皆依法規與誠信原則執行。
                <br />
                <br />
                我們以「保護旅客權益」為核心，建立一致且公平的價格與交易環境，確保旅客不會因不同通路而承受不同價格。
                <br />
                <br />
                同時，本平台也保障業者能在長期、穩定且透明的制度下合作，共同維護健康的住宿生態。
              </p>

              <p className="font-bold">價格規範：</p>

              <p>
                所有加入本平台之業者，其房價不得高於任何其他銷售通路，包含官方網站、其他訂房平台與任何公開或私下銷售方式。
                <br />
                <br />
                此規範僅為保障旅客取得一致且公平之價格，不限制最低價格設定。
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
          <div className="grid grid-cols-1 gap-10">
            <div className="space-y-8">
              <h3 className="text-2xl font-black tracking-widest flex items-center gap-3">
                <span className="w-1 h-10 bg-cyan-400 inline-block" />
                聯絡我們
              </h3>

              <div className="text-lg space-y-2">
                <p className="font-black text-white">
                  官方信箱：{" "}
                  <a
                    className="text-cyan-400 font-black"
                    href="mailto:a0903275025@gmail.com"
                  >
                    a0903275025@gmail.com
                  </a>
                </p>
                <p className="font-black text-white">
                  官方手機：{" "}
                  <a className="text-cyan-400 font-black" href="tel:0903275025">
                    0903275025
                  </a>
                </p>
                <p className="font-black text-white">
                  官方 LINE 客服：{" "}
                  <a
                    href="https://line.me/R/ti/p/你的官方LINEID"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#39FF14] font-black"
                  >
                    官方 LINE 客服
                  </a>
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 mt-20 pt-10 flex flex-col md:flex-row items-center justify-center gap-10 text-slate-500 text-sm font-bold">
          <Link
            to="/super_admin_panel"
            className="hover:text-cyan-400 transition-colors"
          >
            🔐 總部控制中心（網頁管理員專用）
          </Link>
          <Link
            to="/merchant"
            className="hover:text-cyan-400 transition-colors"
          >
            🏢 業者登錄入口
          </Link>
        </div>

        <p className="text-center text-[11px] text-slate-600 font-black tracking-[0.2em] mt-8 uppercase">
          © 2026 YILANSTAY 宜蘭民宿訂房網｜負責人：志鴻（個人賣家服務）｜ALL
          RIGHTS RESERVED.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
