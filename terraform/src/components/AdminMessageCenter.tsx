import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { MessageSquare, ShieldAlert, CreditCard, HeadphonesIcon, X } from 'lucide-react';
import ChatWindow from './ChatWindow';
import { UserProfile } from '../types';

interface AdminMessageCenterProps {
  adminProfile: UserProfile;
}

interface ChatRoom {
  id: string;
  type: 'vendor-admin' | 'vendor-traveler' | 'traveler-admin';
  participants: string[];
  lastMessage: string;
  lastMessageAt: any;
}

interface Violation {
  id: string;
  userId: string;
  userEmail: string;
  type: string;
  count: number;
  timestamp: any;
}

type CenterTab = 'vendor-admin' | 'monitor' | 'support';

const AdminMessageCenter = ({ adminProfile }: AdminMessageCenterProps) => {
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);
  const [violations, setViolations] = useState<Violation[]>([]);
  const [selectedVendorRoom, setSelectedVendorRoom] = useState<ChatRoom | null>(null);
  const [selectedTravelerRoom, setSelectedTravelerRoom] = useState<ChatRoom | null>(null);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'chat_rooms'), (snap) => {
      setChatRooms(snap.docs.map(d => ({ id: d.id, ...d.data() } as ChatRoom)));
    });
    return unsub;
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'violations'), orderBy('timestamp', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setViolations(snap.docs.map(d => ({ id: d.id, ...d.data() } as Violation)));
    });
    return unsub;
  }, []);

  const vendorRooms = chatRooms.filter(r => r.type === 'vendor-admin');
  const travelerRooms = chatRooms.filter(r => r.type === 'traveler-admin');

  const MiniRoomList = ({ rooms, selectedId, onSelect, title, color }: any) => (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-950/40 backdrop-blur-xl border border-white/5 rounded-[2rem] overflow-hidden">
      <div className={`px-6 py-4 border-b border-white/5 flex items-center justify-between bg-gradient-to-r ${color}`}>
        <h4 className="text-xs font-black text-white uppercase tracking-widest">{title}</h4>
        <span className="text-[10px] bg-black/20 text-white px-2 py-0.5 rounded-full font-bold">{rooms.length}</span>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
        {rooms.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center opacity-20 py-10">
            <MessageSquare size={24} />
            <p className="text-[10px] font-bold mt-2">尚無對話</p>
          </div>
        )}
        {rooms.map((room: any) => (
          <button
            key={room.id}
            onClick={() => onSelect(room)}
            className={`w-full text-left p-4 rounded-2xl border transition-all ${
              selectedId === room.id
                ? 'bg-white/10 border-white/20 shadow-lg'
                : 'bg-white/5 border-white/5 hover:bg-white/10'
            }`}
          >
            <p className="text-[10px] font-black text-white truncate mb-1">{room.id.split('_').pop() || room.id}</p>
            <p className="text-[9px] text-zinc-500 truncate">{room.lastMessage || '無訊息'}</p>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="h-full flex flex-col gap-6">
      {/* 頂部數據概覽 */}
      <div className="flex gap-4 shrink-0">
        <div className="flex-1 p-6 bg-emerald-500/5 border border-emerald-500/20 rounded-3xl flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400">
                <CreditCard size={20} />
              </div>
              <div>
                <p className="text-[10px] text-emerald-500/60 font-black uppercase">業者支援頻道</p>
                <p className="text-xl font-black text-white">{vendorRooms.length} <span className="text-sm font-medium opacity-40">個對話</span></p>
              </div>
            </div>
        </div>
        <div className="flex-1 p-6 bg-rose-500/5 border border-rose-500/20 rounded-3xl flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-rose-500/20 rounded-xl flex items-center justify-center text-rose-400">
                <HeadphonesIcon size={20} />
              </div>
              <div>
                <p className="text-[10px] text-rose-500/60 font-black uppercase">旅客客服中心</p>
                <p className="text-xl font-black text-white">{travelerRooms.length} <span className="text-sm font-medium opacity-40">個對話</span></p>
              </div>
            </div>
        </div>
      </div>

      {/* 雙窗對話分欄 */}
      <div className="flex-1 grid grid-cols-2 gap-6 min-h-0">
        {/* 業者分欄 */}
        <div className="flex flex-col gap-4">
          <div className="flex-1 flex flex-col gap-4 bg-zinc-900/50 rounded-[3rem] border border-white/5 p-4">
             {!selectedVendorRoom ? (
               <MiniRoomList 
                 rooms={vendorRooms} 
                 selectedId={null} 
                 onSelect={setSelectedVendorRoom} 
                 title="業者對話列表" 
                 color="from-emerald-600/20 to-transparent"
               />
             ) : (
               <div className="flex-1 flex flex-col bg-slate-950/80 rounded-[2.5rem] overflow-hidden border border-white/10 relative">
                  <button onClick={() => setSelectedVendorRoom(null)} className="absolute top-4 right-4 z-50 p-2 bg-white/5 hover:bg-white/10 rounded-full text-white/40 hover:text-white transition-all">
                    <X size={16} />
                  </button>
                  <ChatWindow
                    currentUser={{ uid: adminProfile.uid, name: '管理員', role: 'admin' }}
                    targetUser={{ uid: 'vendor', name: '業者端' }}
                    roomId={selectedVendorRoom.id}
                    type="vendor-admin"
                  />
               </div>
             )}
          </div>
        </div>

        {/* 旅客分欄 */}
        <div className="flex flex-col gap-4">
          <div className="flex-1 flex flex-col gap-4 bg-zinc-900/50 rounded-[3rem] border border-white/5 p-4">
             {!selectedTravelerRoom ? (
               <MiniRoomList 
                 rooms={travelerRooms} 
                 selectedId={null} 
                 onSelect={setSelectedTravelerRoom} 
                 title="旅客諮詢列表" 
                 color="from-rose-600/20 to-transparent"
               />
             ) : (
               <div className="flex-1 flex flex-col bg-slate-950/80 rounded-[2.5rem] overflow-hidden border border-white/10 relative">
                  <button onClick={() => setSelectedTravelerRoom(null)} className="absolute top-4 right-4 z-50 p-2 bg-white/5 hover:bg-white/10 rounded-full text-white/40 hover:text-white transition-all">
                    <X size={16} />
                  </button>
                  <ChatWindow
                    currentUser={{ uid: adminProfile.uid, name: '客服管理員', role: 'admin' }}
                    targetUser={{ uid: 'traveler', name: '旅客端' }}
                    roomId={selectedTravelerRoom.id}
                    type="traveler-admin"
                  />
               </div>
             )}
          </div>
        </div>
      </div>

      {/* 底部監控條 */}
      <div className="p-4 bg-slate-950/80 backdrop-blur-2xl border border-white/5 rounded-2xl flex items-center justify-between shrink-0 overflow-hidden">
        <div className="flex items-center gap-4">
           <div className="flex items-center gap-2 text-rose-500 animate-pulse">
             <ShieldAlert size={14} />
             <span className="text-[10px] font-black uppercase">違規監控中</span>
           </div>
           <div className="h-4 w-px bg-white/10 mx-2" />
           <div className="flex gap-4 overflow-x-auto no-scrollbar max-w-2xl">
              {violations.slice(0, 3).map(v => (
                <span key={v.id} className="text-[9px] text-zinc-500">
                  ⚠️ <span className="text-zinc-300">{v.userEmail.split('@')[0]}</span> {v.type} ({v.count})
                </span>
              ))}
              {violations.length === 0 && <span className="text-[9px] text-zinc-600 italic">目前無安全警報</span>}
           </div>
        </div>
        <button className="text-[9px] font-black text-white/40 hover:text-white uppercase tracking-widest">查看完整日誌 →</button>
      </div>
    </div>
  );
};

export default AdminMessageCenter;
