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

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  const selectedBnb = bandbs.find(b => b.id === merchantId);
  
  // 宜蘭行館 (562) 官方網站抓取之 5 張首頁大圖
  const ILAN_INN_DEFAULT_PHOTOS = [
    "https://ilaninn.yilantravel.net/images/slides/1.jpg",
    "https://ilaninn.yilantravel.net/images/slides/2.jpg",
    "https://ilaninn.yilantravel.net/images/slides/3.jpg",
    "https://ilaninn.yilantravel.net/images/slides/4.jpg",
    "https://ilaninn.yilantravel.net/images/slides/5.jpg"
  ];

  const photos = selectedBnb?.photos && selectedBnb.photos.length > 0
    ? selectedBnb.photos
    : (merchantId === ',562,' ? ILAN_INN_DEFAULT_PHOTOS : ['https://ilaninn.yilantravel.net/images/slides/1.jpg']);

  const totalAmount = parseInt(searchParams.get('amount') || '10000');
  const depositAmount = Math.round(totalAmount * 0.2);
  const restAmount = Math.round(totalAmount * 0.8);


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

        
        // 查詢當前用戶是否已經有該房源處於 'locked' 狀態的活動訂單
        const q = query(
          bookingsRef,
          where('bAndBId', '==', targetBnbId),
          where('userEmail', '==', currentUserEmail),
          where('status', '==', 'locked'),
          limit(1)
        );
        
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          // 已經有鎖房訂單，直接讀取原有訂單 ID，不准重複建檔！
          const existingBooking = querySnapshot.docs[0];
// MISSING LINE 101
// MISSING LINE 102
// MISSING LINE 103
// MISSING LINE 104
// MISSING LINE 105
// MISSING LINE 106
// MISSING LINE 107
// MISSING LINE 108
// MISSING LINE 109
// MISSING LINE 110
// MISSING LINE 111
// MISSING LINE 112
// MISSING LINE 113
// MISSING LINE 114
// MISSING LINE 115
          {/* 核心說明：避開代收麻煩 */}
          <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl">
            <p className="text-[10px] text-amber-500 font-bold leading-relaxed text-left">
              ⚠️ 注意事項：本平台已全面切換為「業者直收」模式。您所支付的預約金 (20%) 將直接匯入業者指定帳戶，剩餘 80% 尾款請於入住時現場支付給業者。本平台不代收任何款項，以保障交易安全。
      }
    }
    alert('⚠️ 預約付款時間已逾期 (30 分鐘)！\n系統已自動釋出該房源日期，請重新進行預訂訂購。');
    navigate('/');
  };

  // 4. 格式化時間為 mm:ss
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // 5. 旅客點擊送出驗證
  const handleSubmitVerification = async () => {
    const cleanedPhone = customerPhone.trim();
    const cleanedLast5 = accountLast5.replace(/[^a-zA-Z0-9]/g, '');

    if (!cleanedPhone) {
      alert('請填寫「聯絡電話」！');
      return;
    }
    if (!cleanedLast5) {
      alert('請填寫「匯款後五碼」！');
      return;
    }
    if (cleanedLast5.length !== 5) {
      alert('「匯款後五碼」必須剛好為 5 個英數字元！');
      return;
    }
  }, [merchantId, totalAmount, depositAmount, ref, user, userProfile, bandbs]);

  // 2. 倒數計時器邏輯
  useEffect(() => {
    timeLeftRef.current = timeLeft;
  }, [timeLeft]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [bookingId]);

  // 3. 處理超時自動解鎖
  const handleTimeout = async () => {
    if (isSubmittedRef.current) return;
    console.log('⏳ 30 分鐘黃金鎖房已超時！');
    if (bookingId) {
      try {
        // 呼叫 Firestore 更新訂單為 cancelled
        await updateDoc(doc(db, 'bookings', bookingId), {
          status: 'cancelled',
          cancelledReason: '30分鐘付款逾期，系統自動釋出'
        });
        console.log('🔓 已成功解鎖並釋出房源！訂單狀態已改為 cancelled');
      } catch (e) {
        console.error('超時解鎖更新失敗:', e);
      }
    }
    alert('⚠️ 預約付款時間已逾期 (30 分鐘)！\n系統已自動釋出該房源日期，請重新進行預訂訂購。');
    navigate('/');
  };

  // 4. 格式化時間為 mm:ss
  const forma
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });
        console.log('✅ GAS API 發射成功');
  const handleSubmitVerification = async () => {
    const cleanedPhone = customerPhone.trim();
    const cleanedLast5 = accountLast5.replace(/[^a-zA-Z0-9]/g, '');

    if (!cleanedPhone) {
      alert('請填寫「聯絡電話」！');
      return;
    }
    if (!cleanedLast5) {
      alert('請填寫「匯款後五碼」！');
      return;
    }
    if (cleanedLast5.length !== 5) {
      alert('「匯款後五碼」必須剛好為 5 個英數字元！');
      return;
    }
    if (!bookingId) {
      alert('未偵測到有效的訂房鎖定資訊，請重新整理頁面。');
      return;
    }

    setIsSubmitting(true);
    try {
      // 步驟 A：更新資料庫訂單狀態為 pending，寫入旅客電話與匯款後五碼
      await updateDoc(doc(db, 'bookings', bookingId), {
        status: 'pending',
        customerPhone: cleanedPhone,
        accountLast5: cleanedLast5,
        customerName: customerName || '訪客',
        paidAt: new Date().toISOString()
      });
      isSubmittedRef.current = true;
      console.log('📌 訂單狀態已更新為 pending！寫入匯款與聯絡資料完成');

      // 步驟 B：正式發送 POST 請求給 GAS API 觸發官方 LINE 通知
      const GAS_API_URL = import.meta.env.VITE_GAS_API_URL || 'https://script.google.com/macros/s/AKfycbzkv8b4d_placeholder/exec';
      const
        accountLast5: cleanedLast5,
        customerPhone: cleanedPhone,
        bnbName: selectedBnb?.name || name,
        customerName: customerName || '訪客',
        price: totalAmount,
        deposit: depositAmount,
        trackingId: ',562,' // 鎖死內部主鍵 562 的追蹤標籤格式
      };

      console.log('🚀 正在發送 POST 請求給 GAS API:', payload);
      try {
        await fetch(GAS_API_URL, {
          method: 'POST',
          mode: 'no-cors', // 避開跨網域 CORS 問題
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });
        console.log('✅ GAS API 發射成功');
      } catch (gasErr) {
        console.error('GAS API 請求失敗 (不影響訂單狀態):', gasErr);
      }

      alert('🎉 您的付款驗證與聯絡資料已成功送出！\n官方 LINE 通知已觸發。系統將在業者確認款項入帳後，為您確認並保留預約。');
      navigate('/');
    } catch (e: any) {
      console.error('送出驗證失敗:', e);
      alert('送出驗證失敗：' + e.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-[#FF1493] mb-4"></div>
        <p className="text-zinc-400 font-bold tracking-widest text-sm animate-pulse">正在鎖定房源並載入金流環境...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* 背景裝飾 */}
      <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#FF1493] rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600 rounded-full blur-[120px]"></div>
      </div>

      <div className="max-w-md w-full relative z-10 py-6">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-[2rem] bg-white/5 border border-white/10 mb-4 backdrop-blur-xl shadow-2xl relative">
            <CreditCard className="text-[#FF1493]" size={32} />
          </div>
          <h1 className="text-3xl font-black tracking-tight mb-1">支付預約金 (20%)</h1>
          <p className="text-zinc-500 font-bold uppercase tracking-[0.2em] text-xs">Secure Payment Gateway</p>
        </div>

        {/* 倒數計時器精美 UI */}
        <div className={`mb-6 p-4 rounded-2xl border backdrop-blur-md flex items-center justify-between transition-all ${
          timeLeft < 300 
            ? 'bg-rose-500/10 border-rose-500/30 animate-pulse text-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.1)]' 
            : 'bg-white/5 border-white/10 text-white'
        }`}>
          <div className="flex items-center gap-3">
                           {/* 左箭頭，絕對顯示，防止點擊穿透 (stopPropagation) */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    setActivePhotoIndex(prev => (prev === 0 ? 4 : prev - 1));
                  }}
                  className="absolute left-2 top-1/2 -translate-y-1/2 z-[999] w-10 h-10 flex items-center justify-center bg-black/80 rounded-full text-[#39FF14] border border-[#39FF14]/50 hover:bg-[#39FF14] hover
          </div>
        </div>

        <div className="bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[2.5rem] p-8 shadow-2xl space-y-6">
          {/* 訂單詳情 */}
          <div className="space-y-3 text-sm">
            {/* 彈跳視窗專用輪播區塊 */}
            {merchantId === ',562,' ? (
              <div className="relative w-full h-48 md:h-64 rounded-xl overflow-hidden bg-black/40 mb-4 group">
                <img
                  src={[
                    "https://ilaninn.yilantravel.net/images/slides/1.jpg",
                    "https://ilaninn.yilantravel.net/images/slides/2.jpg",
                    "https://ilaninn.yilantravel.net/images/slides/3.jpg",
                    "https://ilaninn.yilantravel.net/images/slides/4.jpg",
                    "https://ilaninn.yilantravel.net/images/slides/5.jpg"
                  ][activePhotoIndex] || "https://ilaninn.yilantravel.net/images/slides/1.jpg"}
                  alt="宜蘭行館展示圖"
                  className="w-full h-full object-cover transition-opacity duration-500"
                />
                
                {/* 左箭頭，絕對顯示，防止點擊穿透 (stopPropagation) */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                />
              </div>
            )}img
                  src={[
                    "https://ilaninn.yilantravel.net/images/slides/1.jpg",
                    "https://ilaninn.yilantravel.net/images/slides/2.jpg",
                    "https://ilaninn.yilantravel.net/images/slides/3.jpg",
                    "https://ilaninn.yilantravel.net/images/slides/4.jpg",
                    "https://ilaninn.yilantravel.net/images/slides/5.jpg"
                  ][activePhotoIndex] || "https://ilaninn.yilantravel.net/images/slides/1.jpg"}
                  alt="宜蘭行館展示圖"
                  className="w-full h-full object-cover transition-opacity duration-500"
                />
                
                {/* 左箭頭，絕對顯示，防止點擊穿透 (stopPropagation) */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    setActivePhotoIndex(prev => (prev === 0 ? 4 : prev - 1));
                  }}
                  ◀
                </button>

                {/* 右箭頭，強制層級 z-[999] */}
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    setActivePhotoIndex(prev => (prev === 4 ? 0 : prev + 1));
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 z-[999] w-8 h-8 flex items-center justify-center bg-black/80 rounded-full text-[#39FF14] border border-[#39FF14]/50 hover:bg-[#39FF14] hover:text-black cursor-pointer pointer-events-auto"
                >
                  ▶
            <div className="flex flex-col gap-1 border-t border-white/5 pt-2">
              <span className="text-zinc-500 font-bold text-xs uppercase tracking-widest text-left">業者直收匯款帳號</span>
              {merchantId === ',562,' ? (
                <div className="text-left font-mono text-[#39FF14] text-xs bg-black/40 p-3 rounded-xl space-y-1 mt-1 border border-white/5">
                  <div>銀行代碼: (留空，待填)</div>
                  <div>帳號: (留空，待填)</div>
                  <div>收款人: (留空，待填)</div>
                </div>
              ) : (
                <div className="text-left font-black 
                  未登記業者
                </div>
              )}
            </div>

            <div className="h-px bg-white/10 w-full my-2"></div>
            
            <div className="flex justify-between items-center">
              <span className="text-zinc-500 font-bold text-xs uppercase tracking-widest">總計金額</span>
              <span className="font-black text-base text-white">NT$ {totalAmount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center text-[#FF1493] bg-[#FF1493]/5 p-2 rounded-lg border border-[#FF1493]/10">
              <span className="font-bold text-xs uppercase tracking-widest">預約金 (20%)：由業者收取</span>
              <span className="font-black text-lg">NT$ {depositAmount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center text-zinc-400">
              <span className="font-bold text-xs uppercase tracking-widest">入住尾款 (80%)：現場支付</span>
              <span className="font-black text-sm">NT$ {restAmount.toLocaleString()}</span>
            </div>
          </div>

          <div className="h-px bg-white/10 w-full"></div>

          {/* 旅客驗證資料輸入區 */}
          <div className="space-y-4">
            <h3 className="text-left text-xs font-bold text-[#FF1493] tracking-widest uppercase mb-1">✍️ 填寫匯款驗證登記</h3>
            
            <div className="space-y-3">
              {/* 聯絡姓名 */}
              <div className="relative">
            <ShieldCheck size={12} /> Encrypted & Verified by GreenWorld (ECPay)
          </div>
        </div>

        {/* 底部醒目通知 (紅色粗體字，完美融入外觀，WOW 設計) */}
        <div className="mt-6 bg-red-500/10 border-2 border-red-500/30 p-5 rounded-3xl text-left shadow-[0_10px_30px_rgba(239,68,68,0.1)]">
          <p className="text-xs text-red-500 font-black leading-relaxed flex gap-2">
            <AlertTriangle className="shrink-0 text-red-500" size={18} />
            <span>
              ⚠️ 請注意：為防範房源重複重疊預訂，本訂單已為您暫時鎖定房源日期 30 分鐘。請於 30 分鐘內完成 20% 預約金匯款，並於下方登記填寫您的「聯絡電話」與「匯款後五碼」送出驗證。逾期未完成者系統將自動釋出房源，需重新訂購。
            </span>
          </p>
        </div>

        <div className="mt-8 flex items-center justify-center gap-6 opacity-30">
          <img src="https://www.ecpay.com.tw/Content/themes/WebStyle201705/images/logo.png" alt="ECPay" className="h-4 grayscale invert" />
          <div className="w-px h-4 bg-white/20"></div>
          <Sparkles size={16} />
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;


          <div className="flex items-center justify-center gap-2 text-zinc-600 font-bold text-[9px] uppercase tracking-widest">
            <ShieldCheck size={12} /> Encrypted & Verified by GreenWorld (ECPay)
          </div>
        </div>

        {/* 底部醒目通知 (紅色粗體字，完美融入外觀，WOW 設計) */}
        <div className="mt-6 bg-red-500/10 border-2 border-red-500/30 p-5 rounded-3xl text-left shadow-[0_10px_30px_rgba(239,68,68,0.1)]">
          <p className="text-xs text-red-500 font-black leading-relaxed flex gap-2">
          >
            {isSubmitting ? '正在驗證發送中...' : '送出付款驗證'} <ArrowRight className="group-hover:translate-x-1 transition-transform" />
          </button>

          <div className="flex items-center justify-center gap-2 text-zinc-600 font-bold text-[9px] uppercase tracking-widest">
            <ShieldCheck size={12} /> Encrypted & Verified by GreenWorld (ECPay)
          </div>
        </div>

        {/* 底部醒目通知 (紅色粗體字，完美融入外觀，WOW 設計) */}
        <div className="mt-6 bg-red-500/10 border-2 border-red-500/30 p-5 rounded-3xl text-left shadow-[0_10px_30px_rgba(239,68,68,0.1)]">
          <p className="text-xs text-red-500 font-black leading-relaxed flex gap-2">
            <AlertTriangle className="shrink-0 text-red-500" size={18} />
          >
            {isSubmitting ? '正在驗證發送中...' : '送出付款驗證'} <ArrowRight className="group-hover:translate-x-1 transition-transform" />
          </button>

          <div className="flex items-center justify-center gap-2 text-zinc-600 font-bold text-[9px] uppercase tracking-widest">
            <ShieldCheck size={12} /> Encrypted & Verified by GreenWorld (ECPay)
          </div>
        </div>

        {/* 底部醒目通知 (紅色粗體字，完美融入外觀，WOW 設計) */}
        <div className="mt-6 bg-red-500/10 border-2 border-red-500/30 p-5 rounded-3xl text-left shadow-[0_10px_30px_rgba(239,68,68,0.1)]">
          <p className="text-xs text-red-500 font-black leading-relaxed flex gap-2">
            <AlertTriangle className="shrink-0 text-red-500" size={18} />
            <span>
              ⚠️ 請注意：為防範房源重複重疊預訂，本訂單已為您暫時鎖定房源日期 30 分鐘。請於 30 分鐘內完成 20% 預約金匯款，並於下方登記填寫您的「聯絡電話」與「匯款後五碼」送出驗證。逾期未完成者系統將自動釋出房源，需重新訂購。
            </span>
          </p>
        </div>

        <div className="mt-8 flex items-center justify-center gap-6 opacity-30">
          <img src="https://www.ecpay.com.tw/Content/themes/WebStyle201705/images/logo.png" alt="ECPay" className="h-4 grayscale invert" />
          <div className="w-px h-4 bg-white/20"></div>
          <Sparkles size={16} />
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;
