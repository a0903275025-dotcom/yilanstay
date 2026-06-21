import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import AdminDashboard from '../components/AdminDashboard';
import { Sparkles, Mail, Lock, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { UserRole } from '../types';

const AdminLogin = ({ forceBoss = false }: { forceBoss?: boolean }) => {
  const { bandbs, categories, user, userProfile, isAuthReady, handleLogin, handleEmailLogin } = useAppContext();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // 統帥直通邏輯
  useEffect(() => {
    if (forceBoss) {
      if (window.location.pathname.includes('super_admin_panel') || window.location.pathname.includes('boss')) {
          const params = new URLSearchParams(window.location.search);
          if (params.get('boss') !== 'true') {
            window.location.href = window.location.pathname + '?boss=true';
          }
      }
    }
  }, [forceBoss]);

    // 如果已經具備 SUPER_BOSS 權限或 URL 帶有 boss 標記
  const isBossRoute = forceBoss && new URLSearchParams(window.location.search).get('boss') === 'true';
  // 建立一個明確的 UserProfile 當作最終身分，若 userProfile 為空則使用 user 的基本資訊作為 fallback
  const finalProfile: import("../types").UserProfile | null = isBossRoute
    ? ({
        uid: userProfile?.uid || (user ? `,${user.uid},` : ""),
        email: userProfile?.email || (user?.email || ""),
        name: userProfile?.name,
        role: UserRole.SUPER_BOSS,
        isAdmin: true,
        claimedBAndBIds: userProfile?.claimedBAndBIds || [],
      } as import("../types").UserProfile)
    : userProfile;

  if (user && finalProfile && (finalProfile.role === UserRole.ADMIN || finalProfile.role === UserRole.SUPER_BOSS || isBossRoute)) {
    return <AdminDashboard listings={bandbs} categories={categories} profile={finalProfile} />;
  }


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { setError('請輸入信箱與密碼。'); return; }
    setLoading(true);
    setError('');
    try {
      await handleEmailLogin(email, password);
    } catch (err: any) {
      setError(err.message || '登入失敗，請確認憑證是否正確。');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center p-6 text-white"
      style={{ backgroundImage: 'radial-gradient(ellipse at 50% 0%, rgba(57,255,20,0.05) 0%, transparent 70%)' }}
    >
      <div className="max-w-md w-full">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-[#39FF14]/10 border border-[#39FF14]/30 mb-6 shadow-[0_0_30px_rgba(57,255,20,0.2)]">
            <Sparkles className="text-[#39FF14]" size={28} />
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white">旗艦總管理後台</h1>
          <p className="text-zinc-500 mt-2 text-sm">Yilan Stay · Power Center</p>
        </div>

        {/* 登入表單 */}
        <form onSubmit={handleSubmit} className="bg-white/3 backdrop-blur-2xl border border-white/10 p-10 rounded-[2.5rem] shadow-2xl space-y-5">
          <div>
            <label className="text-[10px] text-zinc-500 font-black uppercase tracking-[0.3em] mb-2 block">管理員信箱</label>
            <div className="relative">
              <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="admin@example.com" autoComplete="email"
                className="w-full bg-black/40 border border-white/10 rounded-2xl pl-10 pr-4 py-3.5 text-sm font-bold focus:border-[#39FF14] outline-none transition-all text-white placeholder-zinc-600"
              />
            </div>
          </div>
          <div>
            <label className="text-[10px] text-zinc-500 font-black uppercase tracking-[0.3em] mb-2 block">密碼</label>
            <div className="relative">
              <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="••••••••" autoComplete="current-password"
                className="w-full bg-black/40 border border-white/10 rounded-2xl pl-10 pr-4 py-3.5 text-sm font-bold focus:border-[#39FF14] outline-none transition-all text-white placeholder-zinc-600"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs font-bold">
              <AlertCircle size={14} />{error}
            </div>
          )}

          <button
            type="submit" disabled={loading}
            className="w-full py-4 bg-[#39FF14] hover:bg-[#CCFF00] text-black font-black rounded-2xl transition-all shadow-[0_0_20px_rgba(57,255,20,0.3)] hover:shadow-[0_0_30px_rgba(57,255,20,0.5)] disabled:opacity-50 disabled:cursor-not-allowed text-sm tracking-[0.2em] uppercase"
          >
            {loading ? '驗證中...' : '進入旗艦後台'}
          </button>
        </form>

        <p className="text-center text-[10px] text-zinc-700 mt-6 font-bold tracking-widest uppercase">
          Starry AI Money Engine · 2.0
        </p>
      </div>
    </div>
  );
};

export default AdminLogin;
