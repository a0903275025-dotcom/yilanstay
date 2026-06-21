import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { updateDoc, doc } from "firebase/firestore";
import { ArrowRight, AlertCircle, CheckCircle2, Loader2, Phone, ShieldCheck, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { auth, db } from "../firebase";
import { useAppContext } from "../context/AppContext";
import { BAndB } from "../types";

type ClaimSuccess = {
  success: boolean;
  name: string;
  id: string;
};

const normalizePhone = (value: string) => value.replace(/\D/g, "").trim();

const buildAltPhone = (phone: string) => {
  if (phone.startsWith("886")) return "0" + phone.slice(3);
  if (phone.startsWith("09")) return "886" + phone.slice(1);
  return phone;
};

const wrapCommaId = (value: string) => {
  if (!value) return value;
  return value.startsWith(",") && value.endsWith(",") ? value : `,${value},`;
};

const VendorClaimBox: React.FC = () => {
  const { user, handleLogin, bandbs } = useAppContext();
  const navigate = useNavigate();

  const [phone, setPhone] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [success, setSuccess] = useState<ClaimSuccess | null>(null);
  const [error, setError] = useState<string | null>(null);

  const claimListing = async (listing: BAndB, currentUser: NonNullable<typeof auth.currentUser>) => {
    const claimedCount = bandbs.filter((item) => item.isClaimed).length;
    const shouldJoinMarquee = claimedCount < 12;

    const payload: Partial<BAndB> & Record<string, unknown> = {
      isClaimed: true,
      ownerUid: wrapCommaId(currentUser.uid),
      ownerEmail: currentUser.email || "",
      claimedAt: new Date().toISOString(),
      lastVerified: new Date().toISOString(),
    };

    if (shouldJoinMarquee) {
      payload.isMarquee = true;
    }

    await updateDoc(doc(db, "bandbs", listing.id), payload);
    setSuccess({
      success: true,
      name: listing.name,
      id: wrapCommaId(listing.id),
    });
  };

  const handleClaim = async () => {
    if (!phone.trim()) {
      setError("請輸入手機號碼");
      return;
    }

    setIsChecking(true);
    setError(null);
    setSuccess(null);

    try {
      const mainPhone = normalizePhone(phone);
      const altPhone = buildAltPhone(mainPhone);

      if (!mainPhone) {
        setError("請輸入有效的手機號碼");
        return;
      }

      console.log("=== [業者登入調試] ===");
      console.log("使用者輸入的純數字 (主比對):", mainPhone);
      console.log("使用者輸入的純數字 (備用比對):", altPhone);
      console.log("當前系統載入的民宿資料庫總筆數:", bandbs.length);

      const matchedListing = bandbs.find((item) => {
        const itemPhone = normalizePhone(String(item.phone || ""));
        const itemContactPhone = normalizePhone(String(item.contactPhone || ""));

        console.log(
          `系統正在比對的資料庫電話純數字 - 業者: ${item.name} | phone: "${itemPhone}" | contactPhone: "${itemContactPhone}"`
        );

        const matched =
          !item.isClaimed &&
          (itemPhone === mainPhone ||
            itemPhone === altPhone ||
            itemContactPhone === mainPhone ||
            itemContactPhone === altPhone);

        if (matched) {
          console.log(`🎯 匹配成功！ 業者名稱: ${item.name} | 匹配號碼: ${itemPhone || itemContactPhone}`);
        }

        return matched;
      });

      if (!matchedListing) {
        setError("資料庫中查無此號碼之未認領房源。請確認號碼是否正確或聯繫客服。");
        return;
      }

      let currentUser = user || auth.currentUser;

      if (!currentUser) {
        try {
          await handleLogin();
          currentUser = auth.currentUser;

          if (!currentUser) {
            setError("登入失敗，請先登入後再進行認領。");
            return;
          }
        } catch {
          setError("認領房源需要進行 Google 帳戶驗證登入，請重試。");
          return;
        }
      }

      await claimListing(matchedListing, currentUser);
    } catch (claimError) {
      console.error("Claim error:", claimError);
      setError("系統調度失敗，請稍後再試或聯繫管理員。");
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto my-12 relative px-4 md:px-0">
      <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-[2.5rem] blur opacity-20 transition duration-1000" />

      <div className="relative bg-slate-900 border-2 border-white/10 rounded-[2.5rem] p-6 md:p-12 shadow-2xl overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full -mr-16 -mt-16 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-blue-500/10 rounded-full -ml-16 -mb-16 blur-3xl" />

        <div className="flex flex-col md:flex-row items-center gap-10">
          <div className="flex-1 space-y-6 w-full text-left">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cyan-400/10 border border-cyan-400/20 text-cyan-400 text-xs font-black tracking-widest uppercase">
              <Sparkles size={14} />
              AI 業者認領戰略
            </div>

            <h2 className="text-3xl md:text-4xl font-black text-white tracking-tighter leading-tight">
              找到您的民宿，
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
                立刻啟動旗艦展位
              </span>
            </h2>

            <p className="text-slate-400 font-medium leading-relaxed">
              YilanStay 已預載宜蘭 2,100+ 筆合法民宿資訊。只需通過手機號碼驗證，即可立即接管您的房源，享受 AI 影子管家帶來的自動化媒介服務。
            </p>

            <div className="flex flex-wrap gap-4 text-xs font-bold text-slate-500">
              <div className="flex items-center gap-1">
                <ShieldCheck size={14} className="text-emerald-500" />
                身份即時核對
              </div>
              <div className="flex items-center gap-1">
                <ShieldCheck size={14} className="text-emerald-500" />
                數據一鍵遷移
              </div>
              <div className="flex items-center gap-1">
                <ShieldCheck size={14} className="text-emerald-500" />
                永久經營權益
              </div>
            </div>
          </div>

          <div className="w-full md:w-[400px] bg-black/40 backdrop-blur-xl border border-white/10 rounded-3xl p-6 md:p-8 space-y-6 shrink-0 shadow-2xl">
            {success ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center space-y-6 py-4"
              >
                <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto border-2 border-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.2)]">
                  <CheckCircle2 className="text-emerald-500 w-10 h-10" />
                </div>

                <div className="space-y-2">
                  <h3 className="text-white font-black text-2xl">認領成功！</h3>
                  <p className="text-emerald-400/80 font-bold">{success.name}</p>
                  <p className="text-slate-500 text-xs">房源已與您的帳號完成綁定</p>
                </div>

                <button
                  onClick={() => navigate("/merchant")}
                  className="w-full py-4 bg-cyan-400 text-black font-black rounded-2xl flex items-center justify-center gap-2 hover:bg-cyan-300 transition-all active:scale-95 shadow-lg"
                >
                  進入管理後台
                  <ArrowRight size={18} />
                </button>
              </motion.div>
            ) : (
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-cyan-400 text-xs font-black tracking-widest uppercase ml-1">
                    聯絡人手機號碼
                  </label>

                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Phone className="h-5 w-5 text-slate-500 group-focus-within:text-cyan-400 transition-colors" />
                    </div>

                    <input
                      type="tel"
                      placeholder="0912345678"
                      className="block w-full pl-12 pr-4 py-4 bg-white/5 border border-white/10 rounded-2xl text-white font-bold placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                    />
                  </div>
                </div>

                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold"
                    >
                      <AlertCircle size={14} className="shrink-0 mt-0.5" />
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  onClick={handleClaim}
                  disabled={isChecking}
                  className={`w-full py-5 bg-gradient-to-r from-cyan-400 to-blue-500 text-black font-black rounded-2xl flex items-center justify-center gap-3 transition-all active:scale-95 shadow-xl ${
                    isChecking ? "opacity-50 cursor-not-allowed" : "hover:shadow-cyan-500/20"
                  }`}
                >
                  {isChecking ? (
                    <>
                      <Loader2 size={20} className="animate-spin" />
                      AI 資料比對中...
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={20} />
                      啟動 AI 選定認領
                    </>
                  )}
                </button>

                <p className="text-[10px] text-slate-600 text-center font-bold uppercase tracking-widest">
                  Secure Identity Verification • YilanStay Protocol 4.0
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VendorClaimBox;
