import React, { useEffect, useRef, useState } from "react";
import { sendAIMessage } from "../services/aiService";

type ChatMsg = {
  id: string;
  role: "user" | "ai" | "system";
  text: string;
  ts: number;
};

const STORAGE_KEY = "aichat_messages_v1";

const AIChatBox: React.FC = () => {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ReactMarkdown, setReactMarkdown] = useState<any>(null);
  const [remarkGfm, setRemarkGfm] = useState<any>(null);

  const listRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    // load session messages
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) setMessages(JSON.parse(raw));
    } catch (e) {
      console.warn("Failed to load session messages", e);
    }

    // try dynamic import of react-markdown + remark-gfm for better markdown support
    (async () => {
      try {
        const rm = await import("react-markdown");
        const gfm = await import("remark-gfm");
        setReactMarkdown(() => rm.default || rm);
        setRemarkGfm(() => gfm.default || gfm);
      } catch (e) {
        // packages not installed — fallback will be used
        console.info("react-markdown or remark-gfm not available, using fallback rendering.");
      }
    })();
  }, []);

  useEffect(() => {
    // persist session
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch (e) {
      console.warn("Failed to persist session messages", e);
    }
    // auto scroll
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  const appendMessage = (msg: ChatMsg) => {
    setMessages((m) => [...m, msg]);
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    setError(null);
    const userMsg: ChatMsg = {
      id: String(Date.now()) + "_u",
      role: "user",
      text: input,
      ts: Date.now(),
    };
    appendMessage(userMsg);
    setInput("");
    setLoading(true);

    // Prepare history in minimal format
    const history = messages.map((m) => ({ role: m.role, text: m.text }));
    history.push({ role: userMsg.role, text: userMsg.text });

    try {
      const reply = await sendAIMessage(userMsg.text, history as any);
      const aiMsg: ChatMsg = {
        id: String(Date.now()) + "_a",
        role: "ai",
        text: reply || "(無回覆)",
        ts: Date.now(),
      };
      appendMessage(aiMsg);
    } catch (e: any) {
      console.error("AI send error:", e);
      const sys: ChatMsg = {
        id: String(Date.now()) + "_s",
        role: "system",
        text: "發生錯誤，請稍後再試。",
        ts: Date.now(),
      };
      appendMessage(sys);
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const renderMessage = (m: ChatMsg) => {
    const content = m.text || "";
    if (ReactMarkdown) {
      const RM = ReactMarkdown;
      return (
        <RM remarkPlugins={remarkGfm ? [remarkGfm] : []} children={content} />
      );
    }
    // fallback: simple markdown-ish rendering for code blocks and paragraphs
    const parts: React.ReactNode[] = [];
    const lines = content.split(/\n/);
    let inCode = false;
    let codeBuf: string[] = [];
    lines.forEach((line, idx) => {
      if (line.trim().startsWith("```") ) {
        if (!inCode) {
          inCode = true;
          codeBuf = [];
        } else {
          inCode = false;
          parts.push(
            <pre key={"code_" + idx} style={{ background: "#0b0b0b", color: "#e6e6e6", padding: 8, borderRadius: 6, overflowX: "auto" }}>
              <code>{codeBuf.join("\n")}</code>
            </pre>
          );
        }
      } else if (inCode) {
        codeBuf.push(line);
      } else {
        // quick inline markdown: headings and bold not processed — keep simple
        parts.push(
          <p key={"p_" + idx} style={{ margin: "6px 0", whiteSpace: "pre-wrap" }}>
            {line}
          </p>
        );
      }
    });
    return <div>{parts}</div>;
  };

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>AI 影子管家</div>
      <div ref={listRef} style={listStyle}>
        {messages.length === 0 && (
          <div style={{ padding: 12, color: "#888" }}>歡迎使用 Yilan Stay AI 影子管家，輸入問題開始聊天。</div>
        )}
        {messages.map((m) => (
          <div key={m.id} style={m.role === "user" ? userBubbleStyle : m.role === "ai" ? aiBubbleStyle : systemBubbleStyle}>
            <div style={{ fontSize: 12, color: "#666", marginBottom: 6 }}>{m.role === "user" ? "你" : m.role === "ai" ? "AI 影子管家" : "系統"}</div>
            <div style={{ fontSize: 15 }}>{renderMessage(m)}</div>
            <div style={{ fontSize: 11, color: "#999", marginTop: 6 }}>{new Date(m.ts).toLocaleTimeString()}</div>
          </div>
        ))}
        {loading && (
          <div style={{ padding: 12, display: "flex", alignItems: "center" }}>
            <div style={spinnerStyle} />
            <div style={{ marginLeft: 8 }}>管家思考中...</div>
          </div>
        )}
      </div>

      <div style={inputBarStyle}>
        <textarea
          ref={textareaRef}
          placeholder="輸入你的問題，按 Enter 送出，Shift+Enter 換行"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          style={textareaStyle}
          rows={2}
        />
        <div style={{ display: "flex", alignItems: "center" }}>
          <button onClick={handleSend} disabled={loading} style={buttonStyle}>
            {loading ? "送出中..." : "送出"}
          </button>
        </div>
      </div>
      {error && <div style={{ color: "#b91c1c", padding: 8 }}>{error}</div>}
    </div>
  );
};

// --- Styles (simple inline for isolation, won't affect other components) ---
const containerStyle: React.CSSProperties = {
  width: "100%",
  maxWidth: 720,
  height: "520px",
  display: "flex",
  flexDirection: "column",
  border: "1px solid #e6e6e6",
  borderRadius: 12,
  overflow: "hidden",
  background: "#fff",
};

const headerStyle: React.CSSProperties = {
  padding: "12px 16px",
  borderBottom: "1px solid #f0f0f0",
  fontWeight: 700,
};

const listStyle: React.CSSProperties = {
  flex: 1,
  padding: 12,
  overflowY: "auto",
  display: "flex",
  flexDirection: "column",
  gap: 8,
  background: "#fafafa",
};

const bubbleBase: React.CSSProperties = {
  maxWidth: "85%",
  padding: "12px",
  borderRadius: 10,
  boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
};

const userBubbleStyle: React.CSSProperties = {
  ...bubbleBase,
  marginLeft: "auto",
  background: "#e6f7ff",
  alignSelf: "flex-end",
};

const aiBubbleStyle: React.CSSProperties = {
  ...bubbleBase,
  marginRight: "auto",
  background: "#fff",
  border: "1px solid #eee",
};

const systemBubbleStyle: React.CSSProperties = {
  ...bubbleBase,
  alignSelf: "center",
  background: "#fff7e6",
  border: "1px solid #fde3a7",
};

const inputBarStyle: React.CSSProperties = {
  padding: 12,
  display: "flex",
  gap: 8,
  alignItems: "flex-end",
  borderTop: "1px solid #f0f0f0",
  background: "#fff",
};

const textareaStyle: React.CSSProperties = {
  flex: 1,
  resize: "none",
  borderRadius: 8,
  border: "1px solid #e5e7eb",
  padding: 10,
  fontSize: 14,
  minHeight: 48,
  maxHeight: 160,
};

const buttonStyle: React.CSSProperties = {
  padding: "8px 12px",
  background: "#0ea5a4",
  color: "white",
  border: "none",
  borderRadius: 8,
  cursor: "pointer",
  fontWeight: 600,
};

const spinnerStyle: React.CSSProperties = {
  width: 16,
  height: 16,
  borderRadius: 8,
  border: "2px solid #ddd",
  borderTopColor: "#0ea5a4",
  animation: "spin 1s linear infinite",
};

// simple keyframes via injecting style to head (isolated)
const styleEl = document.createElement("style");
styleEl.innerHTML = `@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`;
document.head.appendChild(styleEl);

export default AIChatBox;
