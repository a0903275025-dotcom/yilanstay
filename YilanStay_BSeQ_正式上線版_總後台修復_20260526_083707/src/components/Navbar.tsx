import React, { useState } from "react";
import {
  Menu,
  X,
  LogOut,
  LogIn,
  Globe,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAppContext } from "../context/AppContext";
import { UserRole } from "../types";
import Marquee from "./Marquee";

const LANG_OPTIONS = ["繁", "EN", "JA"];

const Navbar = () => {
  const { user, userProfile, handleLogin, handleLogout } = useAppContext();
  const [isOpen, setIsOpen] = useState(false);
  const [lang, setLang] = useState("繁");
  const navigate = useNavigate();
  const location = useLocation();

  const isAdmin =
    userProfile?.role === UserRole.ADMIN ||
    userProfile?.role === UserRole.SUPER_BOSS;
  const isOperator =
    userProfile?.role === UserRole.OPERATOR ||
    isAdmin ||
    userProfile?.role === "commander";

  // 管理員顯示名稱邏輯：登入後顯示「林鴻 總體管理員」
  const adminDisplayName =
    user && isAdmin ? (user.displayName || "林鴻") + " 總體管理員" : null;

  return (
    <nav className="sticky top-0 z-[100] w-full">
      {/* 頂部深藍跑馬燈 */}
      <div className="w-full bg-[#030b1a] border-b border-cyan-900/60 h-8 overflow-hidden">
        <Marquee />
      </div>

      {/* 主導航列 */}
      <div className="bg-slate-950/95 backdrop-blur-2xl border-b border-white/10 shadow-2xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">

            {/* 左：品牌 LOGO */}
            <Link to="/" className="flex flex-col leading-tight group shrink-0">
              <span className="text-base md:text-lg font-black tracking-widest text-[#FF2D7A] group-hover:text-[#ff5fa0] transition-colors uppercase">
                YilanStay
              </span>
              <span className="text-[9px] font-black tracking-[0.3em] text-cyan-400/80 uppercase">
                FLAGSHIP EXHIBITION
              </span>
            </Link>

            {/* 中：桌面版導航連結 */}
            <div className="hidden md:flex items-center gap-6 ml-8">
              <Link
                to="/"
                className={`text-sm font-bold transition-colors ${location.pathname === "/" ? "text-cyan-400" : "text-white/60 hover:text-white"}`}
              >
                首頁
              </Link>

              {isOperator && (
                <Link
                  to="/merchant"
                  className={`text-sm font-bold transition-colors ${location.pathname === "/merchant" ? "text-cyan-400" : "text-white/60 hover:text-white"}`}
                >
                  業者後台
                </Link>
              )}

              {isAdmin && (
                <Link
                  to="/admin"
                  className={`text-sm font-bold transition-colors ${location.pathname === "/admin" ? "text-cyan-400" : "text-white/60 hover:text-white"}`}
                >
                  總後台
                </Link>
              )}
            </div>

            {/* 右：語言切換 + 使用者區塊 */}
            <div className="hidden md:flex items-center gap-4 ml-auto">
              {/* 語言切換 */}
              <div className="flex items-center gap-1 text-[11px] font-black text-white/40 border border-white/10 rounded-lg px-2 py-1">
                <Globe size={11} className="mr-1" />
                {LANG_OPTIONS.map((l, i) => (
                  <React.Fragment key={l}>
                    <button
                      onClick={() => setLang(l)}
                      className={`hover:text-cyan-400 transition-colors ${lang === l ? "text-cyan-400" : ""}`}
                    >
                      {l}
                    </button>
                    {i < LANG_OPTIONS.length - 1 && (
                      <span className="text-white/20 mx-0.5">|</span>
                    )}
                  </React.Fragment>
                ))}
              </div>

              {user ? (
                <div className="flex items-center gap-3 pl-4 border-l border-white/10">
                  <div className="flex flex-col items-end">
                    <span className="text-xs font-black text-white">
                      {user.displayName || "使用者"}
                    </span>
                    <span className="text-[10px] text-cyan-400 font-bold">
                      {adminDisplayName
                        ? "🔐 " + adminDisplayName
                        : userProfile?.role === "operator"
                          ? "🏨 業者"
                          : "旅客"}
                    </span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="p-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-white/60 hover:text-red-400 transition-all border border-white/10"
                  >
                    <LogOut size={16} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => navigate("/merchant")}
                  className="px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black rounded-xl transition-all shadow-lg shadow-cyan-500/20 flex items-center gap-2 text-xs"
                >
                  <LogIn size={15} /> 業者入口 / 登入
                </button>
              )}
            </div>

            {/* 漢堡選單 (手機版) */}
            <div className="md:hidden">
              <button
                onClick={() => setIsOpen(!isOpen)}
                className="text-cyan-400 p-2"
              >
                {isOpen ? <X size={26} /> : <Menu size={26} />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 手機版下拉選單 */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-slate-900 border-t border-white/5 overflow-hidden"
          >
            <div className="px-6 py-6 space-y-4">
              <Link
                to="/"
                onClick={() => setIsOpen(false)}
                className="block text-base font-bold text-white/80 hover:text-cyan-400"
              >
                🏠 首頁
              </Link>
              {isOperator && (
                <Link
                  to="/merchant"
                  onClick={() => setIsOpen(false)}
                  className="block text-base font-bold text-white/80 hover:text-cyan-400"
                >
                  業者後台
                </Link>
              )}
              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setIsOpen(false)}
                  className="block text-base font-bold text-white/80 hover:text-cyan-400"
                >
                  總後台
                </Link>
              )}

              {/* 手機版語言切換 */}
              <div className="flex items-center gap-2 text-xs font-bold text-white/40 pt-2 border-t border-white/10">
                <Globe size={13} />
                {LANG_OPTIONS.map((l, i) => (
                  <React.Fragment key={l}>
                    <button
                      onClick={() => setLang(l)}
                      className={`hover:text-cyan-400 transition-colors ${lang === l ? "text-cyan-400" : ""}`}
                    >
                      {l}
                    </button>
                    {i < LANG_OPTIONS.length - 1 && <span className="text-white/20">|</span>}
                  </React.Fragment>
                ))}
              </div>

              {!user ? (
                <button
                  onClick={() => {
                    navigate("/merchant");
                    setIsOpen(false);
                  }}
                  className="w-full py-4 bg-cyan-500 text-slate-950 font-black rounded-2xl flex items-center justify-center gap-2 text-sm"
                >
                  <LogIn size={18} /> 業者入口 / 登入
                </button>
              ) : (
                <button
                  onClick={() => {
                    handleLogout();
                    setIsOpen(false);
                  }}
                  className="w-full py-4 bg-white/5 text-red-400 font-bold rounded-2xl border border-red-400/20 text-sm"
                >
                  登出系統
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
