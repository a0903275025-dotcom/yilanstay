import React from 'react';
import { useAppContext } from '../context/AppContext';
import OperatorDashboard from '../components/OperatorDashboard';
import { Navigate } from 'react-router-dom';
import { UserRole } from '../types';

const MerchantPanel: React.FC = () => {
  const { user, userProfile, bandbs, isAuthReady, handleLogin } = useAppContext();

  if (!isAuthReady) return null;

  // 檢查是否為業者 ( role === 'operator' ) 或管理員
  if (user && (userProfile?.role === UserRole.OPERATOR || userProfile?.role === UserRole.ADMIN)) {
    return <OperatorDashboard user={user} profile={userProfile} listings={bandbs} />;
  }

  return (
    <div className="min-h-screen bg-[#0F172A] flex items-center justify-center p-6 text-white">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 p-12 rounded-[3rem] text-center shadow-2xl">
        <h2 className="text-3xl font-black mb-4">業者管理中心</h2>
        <p className="text-slate-400 mb-8 leading-relaxed">請登入您的業者帳號以管理民宿資訊與訂單。如果您尚未認領民宿，請先至首頁連結您的信箱。</p>
        <button 
          onClick={handleLogin}
          className="w-full py-4 bg-indigo-600 text-white font-black rounded-2xl hover:bg-indigo-700 transition-all shadow-[0_0_20px_rgba(79,70,229,0.3)]"
        >
          Google 帳號驗證登入
        </button>
      </div>
    </div>
  );
};

export default MerchantPanel;
