import React from "react";

const BossGate: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#020617] via-purple-900 to-black text-white flex items-center justify-center p-6">
      <div className="text-center space-y-6">
        <h1 className="text-5xl font-black tracking-tight">🚨 Boss Gate</h1>
        <p className="text-xl text-gray-400">此區域已由最高管理員保護</p>
        <p className="text-sm text-gray-500">
          需要 Super Boss 級別權限才能訪問
        </p>
      </div>
    </div>
  );
};

export default BossGate;
