import React, { useState } from "react";
import { MessageCircle, Send } from "lucide-react";

interface CommunicationHubProps {
  title?: string;
}

const CommunicationHub: React.FC<CommunicationHubProps> = ({
  title = "溝通中樞",
}) => {
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");

  const handleSend = () => {
    if (input.trim()) {
      setMessages([...messages, { text: input, timestamp: new Date() }]);
      setInput("");
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <MessageCircle className="w-6 h-6 text-[#39FF14]" />
          <h2 className="text-xl font-bold text-white">{title}</h2>
        </div>

        <div className="space-y-4 mb-6 h-96 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="text-center text-white/50 py-12">
              <p>暫無訊息</p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className="bg-white/5 p-4 rounded-lg border border-white/5"
              >
                <p className="text-white text-sm">{msg.text}</p>
                <p className="text-white/40 text-xs mt-2">
                  {msg.timestamp?.toLocaleTimeString?.()}
                </p>
              </div>
            ))
          )}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleSend()}
            placeholder="輸入訊息..."
            className="flex-1 bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white placeholder-white/50 focus:outline-none focus:border-[#39FF14]"
          />
          <button
            onClick={handleSend}
            className="bg-[#39FF14] hover:bg-[#CCFF00] text-black px-6 py-2 rounded-lg font-bold flex items-center gap-2 transition-all"
          >
            <Send size={18} />
            <span className="hidden sm:inline">發送</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default CommunicationHub;
