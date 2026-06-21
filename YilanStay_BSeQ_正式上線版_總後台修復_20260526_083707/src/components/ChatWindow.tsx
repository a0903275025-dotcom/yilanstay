import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  User,
  Sparkles,
  Send,
  ShieldAlert,
  X,
  AlertTriangle,
} from "lucide-react";
import { getAIChatResponse } from "../services/gemini";
import { db } from "../firebase";
import {
  collection,
  addDoc,
  serverTimestamp,
  onSnapshot,
  query,
  orderBy,
  doc,
  updateDoc,
  increment,
  setDoc,
  getDoc,
} from "firebase/firestore";

interface ChatWindowProps {
  currentUser: { uid: string; name: string; email?: string; role?: string };
  targetUser: { uid: string; name: string };
  roomId: string; // e.g. "vendor_admin_<vendorId>" | "vendor_traveler_<vendorId>_<travelerId>"
  type: "vendor-admin" | "vendor-traveler" | "traveler-admin" | "user-ai";
  aiResponse?: any;
}

interface MsgRecord {
  text: string;
  ts: number;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 數字防火牆核心邏輯 (最高機密層)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const NUMBER_FIREWALL_WINDOW_MS = 60_000; // 60 秒窗口

/** 合併60秒內同一用戶所有訊息文字 */
const buildRecentText = (history: MsgRecord[], newText: string): string => {
  const now = Date.now();
  const recent = history.filter((m) => now - m.ts < NUMBER_FIREWALL_WINDOW_MS);
  return recent.map((m) => m.text).join("") + newText;
};

/**
 * 嚴格數字屏蔽防火牆
 * - 單次訊息含連續 5 位數以上 → 攔截
 * - 60秒內累積訊息拼接後含 5 位數以上 → 攔截
 */
const detectNumberEvasion = (combinedText: string): boolean => {
  // 移除所有非數字字符後的純數字字串
  const digitsOnly = combinedText.replace(/\D/g, "");
  if (digitsOnly.length >= 5) return true;
  // 也檢查原文中連續5位數（允許短距離分隔）
  if (/\d{5,}/.test(combinedText)) return true;
  return false;
};

/** 一般過濾：Email、URL、social ID */
const sanitizeMessage = (
  text: string,
): { filtered: string; violated: boolean } => {
  const patterns = [
    /[a-zA-Z0-9+_.%-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/g,
    /(https?:\/\/[^\s]+)/g,
    /(LINE|Line|line|WeChat|wechat|Telegram|telegram|帳號|匯款|轉帳|戶名|帳戶)\s*[:：]?\s*\S+/gi,
  ];
  let filtered = text;
  let violated = false;
  patterns.forEach((p) => {
    if (p.test(text)) {
      violated = true;
      filtered = filtered.replace(p, (m) =>
        m.toLowerCase().includes("yilanstay") ? m : "[已過濾]",
      );
    }
  });
  return { filtered, violated };
};

const ChatWindow = ({
  currentUser,
  targetUser,
  roomId,
  type,
  aiResponse = null,
}: ChatWindowProps) => {
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [showWarning, setShowWarning] = useState(false);
  const [warningCount, setWarningCount] = useState(0);
  const [warningMsg, setWarningMsg] = useState("");
  const msgHistoryRef = useRef<MsgRecord[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Firestore 即時監聽
  useEffect(() => {
    const roomRef = collection(db, "chat_rooms", roomId, "messages");
    const q = query(roomRef, orderBy("timestamp", "asc"));
    const unsub = onSnapshot(q, (snap: { docs: any[] }) => {
      setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return unsub;
  }, [roomId]);

  // AI 歡迎訊息
  useEffect(() => {
    if (aiResponse && type === "user-ai") {
      setMessages([
        {
          id: "ai-initial",
          senderId: "ai",
          senderName: "AI 訂房秘書",
          content: aiResponse,
          isAi: true,
          timestamp: { seconds: Date.now() / 1000 },
        },
      ]);
    }
  }, [aiResponse, type]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const triggerWarning = useCallback(
    async (isEvasion: boolean) => {
      const count = warningCount + 1;
      setWarningCount(count);

      if (isEvasion) {
        setWarningMsg(
          count >= 3
            ? `🚨 嚴重違規警告（第 ${count} 次）\n\n您已多次嘗試規備系統數字屏蔽，系統已自動通知管理員。\n\n【席位即將停權】 - 再次違規將立即暫停您的首頁跑馬燈席位。`
            : `⚠️ 維護交易安全提醒（第 ${count} 次）\n\n偵測到您嘗試透過分拆方式傳送數字聯絡資訊。\n\n本平台禁止私下交易，請於平台完成所有訂單以保障雙方權益。\n\n多次違規將停權您的席位。`,
        );
      } else {
        setWarningMsg(
          `⚠️ 訊息已被系統攔截\n\n為維護交易安全，對話中禁止提供私人聯絡方式或數字資訊。\n\n請透過平台官方管道完成所有商業往來，謝謝配合。`,
        );
      }

      setShowWarning(true);

      // 記錄違規至 Firestore
      try {
        await addDoc(collection(db, "violations"), {
          userId: currentUser.uid,
          userEmail: currentUser.email || "unknown",
          type: isEvasion ? "number_evasion" : "contact_leak",
          count,
          timestamp: serverTimestamp(),
        });

        // 在 users 文件中標記高風險行為
        const userDocRef = doc(db, "users", currentUser.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          await updateDoc(userDocRef, {
            violationCount: increment(1),
            isHighRisk: count >= 2,
            lastViolationAt: serverTimestamp(),
          });
        } else {
          await setDoc(
            userDocRef,
            {
              uid: currentUser.uid,
              email: currentUser.email || "",
              violationCount: 1,
              isHighRisk: false,
              lastViolationAt: serverTimestamp(),
            },
            { merge: true },
          );
        }
      } catch (err) {
        console.error("Violation log failed:", err);
      }
    },
    [warningCount, currentUser],
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = newMessage.trim();
    if (!text) return;

    // 1. 建立 60 秒滑動視窗文字
    const combined = buildRecentText(msgHistoryRef.current, text);

    // 2. 數字防火牆
    if (detectNumberEvasion(combined)) {
      await triggerWarning(true); // 分拆偵測
      setNewMessage("");
      return;
    }

    // 3. 一般過濾
    const { filtered, violated } = sanitizeMessage(text);
    if (violated) {
      await triggerWarning(false);
      // 仍然傳送過濾後版本
    }

    // 4. 更新本地60秒歷史
    msgHistoryRef.current = [
      ...msgHistoryRef.current.filter(
        (m) => Date.now() - m.ts < NUMBER_FIREWALL_WINDOW_MS,
      ),
      { text, ts: Date.now() },
    ];

    const msgData = {
      senderId: currentUser.uid,
      senderName: currentUser.name,
      content: violated ? filtered : text,
      timestamp: serverTimestamp(),
      type,
    };

    try {
      if (type === "user-ai") {
        // AI 模式：本地狀態
        const userMsg = {
          id: Date.now().toString(),
          ...msgData,
          timestamp: { seconds: Date.now() / 1000 },
        };
        setMessages((prev) => [...prev, userMsg]);
        setNewMessage("");
        const thinkingMsg = {
          id: "thinking",
          senderId: "ai",
          senderName: "AI 影子管家",
          content: "思考中...",
          isAi: true,
          timestamp: { seconds: Date.now() / 1000 },
        };
        setMessages((prev) => [...prev, thinkingMsg]);
        const history = messages.concat(userMsg).map((m) => ({
          role: m.senderId === "ai" ? "assistant" : "user",
          name: m.senderName,
          text: m.content,
        }));
        const reply = await getAIChatResponse(history).catch(
          () => "抱歉，連線出了點問題，請稍後再試。",
        );
        setMessages((prev) =>
          prev
            .filter((m) => m.id !== "thinking")
            .concat({
              id: (Date.now() + 1).toString(),
              senderId: "ai",
              senderName: "AI 影子管家",
              content: reply,
              isAi: true,
              timestamp: { seconds: Date.now() / 1000 },
            }),
        );
      } else {
        // Firestore 即時聊天
        await addDoc(collection(db, "chat_rooms", roomId, "messages"), msgData);
        // 更新 chat_rooms 元數據
        await setDoc(
          doc(db, "chat_rooms", roomId),
          {
            participants: [currentUser.uid, targetUser.uid],
            lastMessage: violated ? filtered : text,
            lastMessageAt: serverTimestamp(),
            type,
          },
          { merge: true },
        );
        setNewMessage("");
      }
    } catch (err) {
      console.error("Send failed:", err);
    }
  };

  const roleColor =
    {
      "vendor-admin": "from-[#39FF14]/60 to-emerald-800",
      "vendor-traveler": "from-violet-600 to-purple-800",
      "traveler-admin": "from-blue-600 to-indigo-800",
      "user-ai": "from-indigo-600 to-purple-700",
    }[type] || "from-slate-700 to-slate-900";

  const roomLabel = {
    "vendor-admin": "業者 ↔ 管理員",
    "vendor-traveler": "業者 ↔ 旅客",
    "traveler-admin": "旅客 ↔ 客服",
    "user-ai": "AI 訂房秘書",
  }[type];

  return (
    <div className="flex flex-col h-full bg-[#0a0f1e] rounded-[2rem] overflow-hidden shadow-2xl border border-white/10 text-left relative">
      {/* 螢光紅警告視窗 */}
      {showWarning && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-sm bg-[#0d0005] border-2 border-red-500 rounded-[2rem] p-8 shadow-[0_0_40px_rgba(239,68,68,0.5)] animate-pulse-once">
            <div className="flex items-center gap-3 mb-5">
              <ShieldAlert
                size={28}
                className="text-red-400 shrink-0 animate-pulse"
              />
              <h3 className="text-red-400 font-black text-lg tracking-tight">
                系統安全警告
              </h3>
            </div>
            <p className="text-red-200/80 text-sm leading-relaxed whitespace-pre-line mb-6">
              {warningMsg}
            </p>
            <p className="text-[10px] text-red-400/50 font-black tracking-widest uppercase mb-6">
              Yilan Stay · Auto Compliance Shield · 違規次數：{warningCount}
            </p>
            <button
              onClick={() => setShowWarning(false)}
              className="w-full py-3 bg-red-500 hover:bg-red-400 text-white font-black rounded-2xl transition-all text-sm tracking-widest uppercase"
            >
              我知道了 · 關閉警告
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div
        className={`bg-gradient-to-r ${roleColor} px-5 py-4 flex items-center justify-between`}
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
            <Sparkles size={14} className="text-white" />
          </div>
          <div>
            <h3 className="font-black text-white text-sm">{targetUser.name}</h3>
            <div className="flex items-center gap-1.5 mt-0.5">
              <div className="w-1.5 h-1.5 rounded-full bg-[#39FF14] animate-pulse" />
              <span className="text-[9px] font-bold text-white/60 uppercase tracking-widest">
                {roomLabel}
              </span>
            </div>
          </div>
        </div>
        {warningCount > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/20 border border-red-500/40 rounded-full">
            <AlertTriangle size={12} className="text-red-400" />
            <span className="text-[9px] font-black text-red-400 uppercase">
              違規 ×{warningCount}
            </span>
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.length === 0 && (
          <div className="h-full flex items-center justify-center opacity-20">
            <p className="text-xs font-black text-zinc-400 uppercase tracking-widest">
              對話將在此顯示
            </p>
          </div>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.senderId === currentUser.uid ? "justify-end" : "justify-start"} items-end gap-2`}
          >
            {m.senderId !== currentUser.uid && (
              <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                {m.isAi ? (
                  <Sparkles size={12} className="text-purple-400" />
                ) : (
                  <User size={12} className="text-zinc-400" />
                )}
              </div>
            )}
            <div
              className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm ${
                m.senderId === currentUser.uid
                  ? "bg-[#39FF14]/20 text-white border border-[#39FF14]/30 rounded-br-none"
                  : m.isAi
                    ? "bg-purple-900/50 text-purple-100 border border-purple-500/20 rounded-bl-none"
                    : "bg-white/8 text-white border border-white/10 rounded-bl-none"
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSend}
        className="p-4 bg-black/40 border-t border-white/5 flex items-center gap-3"
      >
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="輸入訊息..."
          className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white focus:border-[#39FF14] outline-none transition-all placeholder-white/20"
        />
        <button
          type="submit"
          className="w-11 h-11 rounded-2xl bg-[#39FF14] text-black flex items-center justify-center hover:bg-[#CCFF00] transition-all shadow-[0_0_15px_rgba(57,255,20,0.3)]"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
};

export default ChatWindow;
