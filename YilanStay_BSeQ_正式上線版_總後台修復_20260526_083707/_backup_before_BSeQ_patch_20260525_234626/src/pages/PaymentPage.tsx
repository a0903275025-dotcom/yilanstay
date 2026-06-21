import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CreditCard, ShieldCheck, Sparkles, ArrowRight } from 'lucide-react';

const PaymentPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const merchantId = searchParams.get('merchant_id') || '3493476';
  const deposit = searchParams.get('deposit') || '10';
  const ref = searchParams.get('ref') || ',A001,'; // 預設測試 ID
  
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 模擬金流載入環境
    const timer = setTimeout(() => setLoading(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-[#020617] text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* 背景裝飾 */}
      <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#FF1493] rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600 rounded-full blur-[120px]"></div>
      </div>

      <div className="max-w-md w-full relative z-10">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-[2rem] bg-white/5 border border-white/10 mb-6 backdrop-blur-xl shadow-2xl">
            <CreditCard className="text-[#FF1493]" size={32} />
          </div>
          <h1 className="text-4xl font-black tracking-tight mb-2">支付預約金 (10%)</h1>
          <p className="text-zinc-500 font-bold uppercase tracking-[0.2em] text-xs">Secure Payment Gateway</p>
        </div>

        <div className="bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[3rem] p-10 shadow-2xl space-y-8">
          {/* 訂單詳情 */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-zinc-500 font-bold text-xs uppercase tracking-widest">房型名稱</span>
              <span className="text-white font-black truncate max-w-[150px]">{searchParams.get('name') || '精選房型'}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-zinc-500 font-bold text-xs uppercase tracking-widest">收款帳號</span>
              <span className="font-mono text-[#FF1493] font-black">{merchantId}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-zinc-500 font-bold text-xs uppercase tracking-widest">應付金額</span>
              <span className="font-black text-3xl text-white">NT$ {parseInt(searchParams.get('amount') || '0').toLocaleString()}</span>
            </div>
          </div>

          <div className="h-px bg-white/10 w-full"></div>

          {/* 核心說明：避開代收麻煩 */}
          <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl">
            <p className="text-[10px] text-amber-500 font-bold leading-relaxed">
              ⚠️ 注意事項：本平台採「代收訂金」制。您目前支付的僅為總金額之 10% 預約金（確認訂單用），剩餘 90% 之住宿費用請於入住現場與業者結清。本平台不進行全額代收，以確保交易安全。
            </p>
          </div>

          {/* 支付按鈕 */}
          <button 
            className="w-full py-5 bg-[#FF1493] hover:bg-[#FF69B4] text-white font-black rounded-2xl transition-all shadow-[0_0_40px_rgba(255,20,147,0.3)] hover:shadow-[0_0_50px_rgba(255,20,147,0.5)] flex items-center justify-center gap-3 group uppercase tracking-widest text-sm"
            onClick={() => alert(`[系統通刷] 正在啟動 ECPay 金流對接帳號 ${merchantId}...`)}
          >
            立即支付 10% 訂金 <ArrowRight className="group-hover:translate-x-1 transition-transform" />
          </button>

          <div className="flex items-center justify-center gap-2 text-zinc-600 font-bold text-[10px] uppercase tracking-widest">
            <ShieldCheck size={14} /> Encrypted by GreenWorld (ECPay)
          </div>
        </div>

        <div className="mt-10 flex items-center justify-center gap-6 opacity-30">
          <img src="https://www.ecpay.com.tw/Content/themes/WebStyle201705/images/logo.png" alt="ECPay" className="h-4 grayscale invert" />
          <div className="w-px h-4 bg-white/20"></div>
          <Sparkles size={16} />
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;
