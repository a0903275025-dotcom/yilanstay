import React, { useState } from 'react';
import { 
  Sparkles, 
  Menu, 
  X, 
  User, 
  LogOut, 
  LogIn,
  Home as HomeIcon,
  ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import Marquee from './Marquee';

const Navbar = () => {
  const { user, userProfile, handleLogin, handleLogout } = useAppContext();
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const isAdmin = userProfile?.role === 'admin' || userProfile?.role === 'admin_super_boss';
  const isOperator = userProfile?.role === 'operator' || isAdmin || userProfile?.role === 'commander';

  return (
    <nav className="sticky top-0 z-[100] bg-slate-950/90 backdrop-blur-2xl border-b-4 border-amber-500 shadow-2xl w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center cursor-pointer group gap-3">
              <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-amber-500 border border-amber-500/30 group-hover:rotate-6 transition-all">
                <HomeIcon size={24} />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-black text-amber-500 tracking-tighter leading-none">
                  宜蘭民宿
                </span>
                <span className="text-[10px] font-bold text-amber-500/60 tracking-wider">旗艦平台 2.0</span>
              </div>
            </Link>
          </div>

          <div className="flex-1 min-w-0 mx-2 md:mx-6 overflow-hidden max-w-full hidden sm:block md:block">
            <Marquee />
          </div>
          
          <div className="flex-1 min-w-0 mx-2 overflow-hidden max-w-full sm:hidden flex items-center justify-center">
             <div className="scale-75 origin-left md:scale-100 w-full">
               <Marquee />
             </div>
          </div>

          <div className="hidden md:flex items-center gap-6">
            <Link 
              to="/" 
              className={`text-sm font-bold transition-colors ${location.pathname === '/' ? 'text-amber-500' : 'text-white/60 hover:text-white'}`}
            >
              首頁
            </Link>
            
            {isOperator && (
              <Link 
                to="/merchant" 
                className={`text-sm font-bold transition-colors ${location.pathname === '/merchant' ? 'text-amber-500' : 'text-white/60 hover:text-white'}`}
              >
                業者後台
              </Link>
            )}
            
            {isAdmin && (
              <Link 
                to="/admin" 
                className={`text-sm font-bold transition-colors ${location.pathname === '/admin' ? 'text-amber-500' : 'text-white/60 hover:text-white'}`}
              >
                控制中心
              </Link>
            )}

            {user ? (
              <div className="flex items-center gap-4 pl-4 border-l border-white/10">
                <div className="flex flex-col items-end">
                  <span className="text-xs font-bold text-white">{user.displayName || '使用者'}</span>
                  <span className="text-[10px] text-white/40">{userProfile?.role === 'admin' || userProfile?.role === 'admin_super_boss' ? '🔐 總部管理員' : userProfile?.role === 'operator' ? '🏨 業者' : '旅客'}</span>
                </div>
                <button 
                  onClick={handleLogout}
                  className="p-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-white/60 hover:text-red-400 transition-all border border-white/10"
                >
                  <LogOut size={18} />
                </button>
              </div>
            ) : (
              <button 
                onClick={() => navigate('/merchant')}
                className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl transition-all shadow-lg shadow-amber-500/20 flex items-center gap-2"
              >
                <LogIn size={18} /> 業者入口 / 登入
              </button>
            )}
          </div>

          <div className="md:hidden">
            <button onClick={() => setIsOpen(!isOpen)} className="text-amber-500 p-2">
              {isOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-slate-900 border-t border-white/5 overflow-hidden"
          >
            <div className="px-4 py-6 space-y-4">
              <Link to="/" onClick={() => setIsOpen(false)} className="block text-lg font-bold text-white/80 hover:text-amber-500">🏠 首頁</Link>
              {isOperator && (
                <Link to="/merchant" onClick={() => setIsOpen(false)} className="block text-lg font-bold text-white/80 hover:text-amber-500">業者後台</Link>
              )}
              {isAdmin && (
                <Link to="/admin" onClick={() => setIsOpen(false)} className="block text-lg font-bold text-white/80 hover:text-amber-500">控制中心</Link>
              )}
              
              {!user ? (
                <button 
                  onClick={() => { navigate('/merchant'); setIsOpen(false); }}
                  className="w-full py-4 bg-amber-500 text-slate-950 font-black rounded-2xl flex items-center justify-center gap-2"
                >
                  <LogIn size={20} /> 業者入口 / 登入
                </button>
              ) : (
                <button 
                  onClick={() => { handleLogout(); setIsOpen(false); }}
                  className="w-full py-4 bg-white/5 text-red-400 font-bold rounded-2xl border border-red-400/20"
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
