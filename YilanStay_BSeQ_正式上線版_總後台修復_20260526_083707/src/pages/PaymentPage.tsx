import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CreditCard, ShieldCheck, Sparkles, ArrowRight } from "lucide-react";

import { doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";

const PaymentPage: React.FC = () => {
  const [searchParams] = useSearchParams();

  const merchantId = searchParams.get("merchant_id") || "3493476";
  const ref = searchParams.get("ref") || "";
  const amount = searchParams.get("amount") || "0";
  const name = searchParams.get("name") || "精選房型";

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  const handlePaymentReport = async () => {
    if (submitting) return;

    if (!ref) {
      alert("缺少訂單編號");
      return;
    }

    try {
      setSubmitting(true);

      const orderRef = doc(db, "orders", ref);

      // 1️⃣ 更新訂單狀態（進入待業者確認）
      await updateDoc(orderRef, {
        status: "pending_confirm",
        paymentReportedAt: Date.now(),
        reportedAmount: Number(amount),
        merchantId,
        paymentReportLocked: true,
      });

      // 2️⃣ LINE 通知（不影響交易流程）
      try {
        await fetch("/api/line/payment-reported", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            orderId: ref,
            amount,
            merchantId,
          }),
        });
      } catch (e) {
        console.warn("LINE notify failed (ignored)");
      }

      alert("已回報匯款，請等待業者確認入帳");
    } catch (err) {
      console.error("payment report error:", err);
      alert("系統錯誤，請稍後再試");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* 背景 */}
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#FF1493] rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600 rounded-full blur-[120px]" />
      </div>

      <div className="max-w-md w-full relative z-10">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-[2rem] bg-white/5 border border-white/10 mb-6">
            <CreditCard className="text-[#FF1493]" size={32} />
          </div>

          <h1 className="text-4xl font-black mb-2">支付預約金 (20%)</h1>
          <p className="text-zinc-500 text-xs tracking-[0.2em] uppercase">
            Secure Payment Gateway
          </p>
        </div>

        {/* Card */}
        <div className="bg-white/5 border border-white/10 rounded-[3rem] p-10 space-y-8">
          {/* Info */}
          <div className="space-y-4">
            <div className="flex justify-between">
              <span className="text-zinc-500 text-xs">房型名稱</span>
              <span className="font-black">{name}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-zinc-500 text-xs">收款帳號</span>
              <span className="font-mono text-[#FF1493]">{merchantId}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-zinc-500 text-xs">應付金額</span>
              <span className="text-2xl font-black">
                NT$ {Number(amount).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="h-px bg-white/10" />

          {/* Warning */}
          <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl">
            <p className="text-[10px] text-amber-500 font-bold leading-relaxed">
              ⚠️ 本平台僅收 20% 訂金確認訂單，其餘 80% 請於入住現場支付業者
            </p>
          </div>

          {/* Button */}
          <button
            onClick={handlePaymentReport}
            disabled={submitting}
            className={`w-full py-5 font-black rounded-2xl flex items-center justify-center gap-3 uppercase tracking-widest text-sm transition-all
              ${submitting ? "bg-gray-600" : "bg-[#FF1493] hover:bg-[#FF69B4]"}`}
          >
            {submitting ? "處理中..." : "回報已匯款"}
            <ArrowRight />
          </button>

          {/* Footer */}
          <div className="flex items-center justify-center gap-2 text-zinc-600 text-[10px]">
            <ShieldCheck size={14} />
            Encrypted Transaction Flow
          </div>
        </div>

        <div className="mt-10 flex justify-center opacity-30">
          <Sparkles size={16} />
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;
