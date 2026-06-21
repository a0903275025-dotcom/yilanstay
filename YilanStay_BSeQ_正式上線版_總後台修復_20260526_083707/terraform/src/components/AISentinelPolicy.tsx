import React from 'react';
import { 
  ShieldCheck, 
  Eye, 
  ShieldAlert, 
  Coins, 
  Scale 
} from 'lucide-react';
import { BrandStory } from './HomeSections';

interface AISentinelPolicyProps {
  showVision?: boolean;
  showDetails?: boolean;
}

const AISentinelPolicy = ({ showVision = false, showDetails = false }: AISentinelPolicyProps) => (
  <section className="py-24 px-4 bg-zinc-950/50 border-y border-white/5 text-left">
    <div className="max-w-6xl mx-auto">
      {/* Brand Story shows for high trust */}
      <BrandStory />

      {/* Platform Vision Statement - Differentiated Content for Operators */}
      {showVision && (
        <div className="mb-20 px-4 text-center max-w-4xl mx-auto">
          <div className="p-10 md:p-14 rounded-[3.5rem] bg-emerald-500/5 border border-emerald-500/20 backdrop-blur-xl shadow-2xl">
            <h3 className="text-emerald-400 font-bold mb-6 tracking-widest uppercase text-sm">合作夥伴專屬聲明</h3>
            <p className="text-white leading-relaxed text-lg md:text-xl font-medium italic">
               「我們使用最新科技精準導流系統幫您對接優質客源.不只留住客源流向更廣大開發新客源並提供全方位的資訊防護,我們提供旅客與業者即時對話框使消費者更方便了解住宿內容與細節,也可以完整輸入業者資訊提供讓AI辨識讓AI幫你回答使你更方便管理,本平台更會利用google生態系統來做廣告投放使增加平台曝光率~以上提供所有服務~只收取訂單確認收取那訂金(及手續費)並負責後續消費者與業者之間所有問題(依平台訂定合約內容)在此本平台提供優良環境與所有科技系統希望業者大家共同來維繫(宜蘭是個有溫度的好名聲)」
            </p>
            <div className="mt-10 flex items-center justify-center gap-4 text-emerald-500/60 font-bold text-xs">
               <div className="h-px w-12 bg-emerald-500/20"></div>
               <span>宜蘭民宿整合平台 平台理念</span>
               <div className="h-px w-12 bg-emerald-500/20"></div>
            </div>
          </div>
        </div>
      )}

      {showDetails && (
        <div className="max-w-4xl mx-auto space-y-16">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-sm font-medium">
              <ShieldCheck size={18} className="mr-2" /> 宜蘭民宿 AI 影子監控系統 (AI Sentinel)
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-white text-center">全方位資訊防護與 AI 智慧過濾</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 text-left">
            <div className="space-y-6">
              <div className="bg-zinc-900/50 p-8 rounded-3xl border border-white/5 hover:border-emerald-500/30 transition-all group">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-emerald-400 text-left">
                  <ShieldCheck className="group-hover:scale-110 transition-transform" /> 1. 行為特徵與異常意圖監測
                </h3>
                <ul className="space-y-4 text-gray-400 text-sm">
                  <li><strong className="text-white">友善瀏覽機制：</strong> 系統歡迎所有合法訪客進行訂房與旅遊規劃。正常行為將完全不受到任何干擾。</li>
                  <li><strong className="text-white">異常意圖判定：</strong> AI 僅針對「非人為」或「非訂房目的」之自動化採集行為進行監測，確保平台資訊不被惡意利用。</li>
                </ul>
              </div>

              <div className="bg-zinc-900/50 p-8 rounded-3xl border border-white/5 hover:border-emerald-500/30 transition-all group">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-emerald-400 text-left">
                  <Eye className="group-hover:scale-110 transition-transform" /> 2. 資訊隔離 = 基於消費者與民宿業者的隱私保護
                </h3>
                <ul className="space-y-4 text-gray-400 text-sm">
                  <li><strong className="text-white">開放式瀏覽：</strong> 系統歡迎訪客截圖分享房源，方便與親友討論行程。我們深知多人旅遊需共同決策，因此不設截圖限制。</li>
                  <li><strong className="text-white">聯絡資訊金鑰：</strong> 業者聯絡方式預設完全隱藏。僅在旅客「支付訂金」後，系統才釋出聯繫權限，徹底杜絕釣魚與騷擾。</li>
                </ul>
              </div>
            </div>

            <div className="bg-emerald-500/5 p-10 rounded-[3rem] border border-emerald-500/10 flex flex-col justify-between">
              <div>
                <h3 className="text-xl font-bold mb-6 text-emerald-400 flex items-center gap-2 text-left">
                   <ShieldAlert /> 3. AI 安全防護邏輯
                </h3>
                <div className="space-y-8 text-sm">
                  <div className="flex gap-4 group">
                     <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 text-emerald-400 font-bold group-hover:bg-emerald-500 group-hover:text-black transition-all">意圖</div>
                     <p className="text-gray-300">訪客進站後若行為模式異常（如停留過久且無實質互動），AI 將判定為意圖不明，並記錄該行為特徵。</p>
                  </div>
                  <div className="flex gap-4 group">
                     <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 text-emerald-400 font-bold group-hover:bg-emerald-500 group-hover:text-black transition-all">防護</div>
                     <p className="text-gray-300">為確保平台資訊安全，經判定為意圖不明之訪客，AI 將自動執行強制登出，並暫時限制其存取權限。</p>
                  </div>
                </div>
              </div>
              <div className="mt-12 pt-8 border-t border-white/5 text-xs text-zinc-500 italic">
                 ※ 本系統由 Google 專案人員 (宜蘭子弟) 親自操刀研發，秉持守護家鄉民宿名聲之初衷。
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto space-y-16 mt-16">
        {/* 1. Innovative Fee Model Section - Polished */}
        <div className="bg-zinc-900/50 p-10 rounded-[3rem] border border-white/5 text-left space-y-8">
           <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <h3 className="text-2xl font-bold text-white flex items-center gap-3">
                 <Coins className="text-emerald-400" /> 1. 創新的「訂金即手續費」模式
              </h3>
              <div className="px-4 py-1.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold uppercase tracking-[0.2em]">
                 數位轉型．金流零延遲
              </div>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-3">
                 <h4 className="text-white font-bold flex items-center gap-2 text-base">
                    <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px]">精</div>
                    預訂即結案
                 </h4>
                 <p className="text-gray-400 text-sm leading-relaxed">
                    旅客預訂時支付之訂金（合法 10% / 特色 15%）即歸屬平台技術服務費。業者無需進行繁瑣的月終對帳，實現「訂單成立即結案」的高效率。
                 </p>
              </div>
              <div className="space-y-3">
                 <h4 className="text-white font-bold flex items-center gap-2 text-base">
                    <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px]">速</div>
                    尾款即時自收
                 </h4>
                 <p className="text-gray-400 text-sm leading-relaxed">
                    高達 <span className="text-emerald-400 font-bold text-lg">90% 的住宿尾款</span>，由業者於旅客入住時直接收取。無需經由平台轉帳，徹底杜絕撥款等待期，保障資金周轉靈活性。
                 </p>
              </div>
              <div className="space-y-3">
                 <h4 className="text-white font-bold flex items-center gap-2 text-base">
                    <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px]">彈</div>
                    靈活支付方案
                 </h4>
                 <p className="text-gray-400 text-sm leading-relaxed">
                    針對習慣全額線上支付的旅客，平台提供穩定之第三方金流連通服務，所有撥約與費率規範悉依金流服務商之規定執行。
                 </p>
              </div>
           </div>
        </div>

        {/* 2. Rules & Penalties Section - Polished */}
        <div className="bg-zinc-950 p-10 rounded-[3rem] border border-red-500/20 text-left relative overflow-hidden">
           <div className="absolute top-0 right-0 p-10 opacity-[0.03] pointer-events-none">
              <Scale size={200} />
           </div>
           
           <h3 className="text-2xl font-bold text-white mb-8 flex items-center gap-3">
              <Scale className="text-red-500" /> 平台營運規範與誠信守則
           </h3>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-12 relative z-10 text-left">
              <div className="space-y-6">
                 <div className="space-y-2">
                    <h4 className="text-white font-bold text-lg flex items-center gap-2">
                       <div className="w-2 h-2 rounded-full bg-red-500"></div>
                       最低價原則與超賣禁令
                    </h4>
                    <p className="text-gray-400 text-sm leading-relaxed pl-4">
                       為維護旅客公信力，平台房價應低於或等於市面上其他公開管道。嚴格禁止虛報房況、惡意超賣，違者將嚴重影響平台信譽。
                    </p>
                 </div>
                 <div className="p-6 bg-red-500/5 border border-red-500/10 rounded-2xl">
                    <h4 className="text-red-500 font-bold mb-3 flex items-center gap-2 uppercase tracking-widest text-[10px]">
                       違規懲戒制度與數位存證
                    </h4>
                    <p className="text-gray-300 text-sm leading-relaxed">
                       本平台之 **AI 價格巡邏員** 具備自動截圖存證功能。若偵測到外部平台價格低於本平台，系統將自動執行全網頁截圖並植入時間浮水印作為違約證據。
                       <br /><br />
                       <span className="text-white font-bold italic">「本平台之 AI 巡邏員具備自動存證功能，若偵測到價格不對等，將自動生成數位截圖作為違約證據，業者不得異議。」</span>
                       <br /><br />
                       首犯將 <span className="text-white font-bold">停權一個月</span>，累犯者將列入 <span className="text-red-500 font-black animate-pulse">終身黑名單</span>。
                    </p>
                 </div>
              </div>

              <div className="space-y-6">
                 <div className="space-y-2">
                    <h4 className="text-white font-bold text-lg flex items-center gap-2">
                       <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                       惡意棄單保障機制
                    </h4>
                    <p className="text-gray-400 text-sm leading-relaxed pl-4">
                       針對非正常原因之消費者惡意棄單，平台將主動退還手續費予業者，並投注專屬行銷資源補償。
                    </p>
                 </div>
                 <div className="p-6 bg-zinc-900/50 border border-white/5 rounded-2xl">
                    <h4 className="text-emerald-400 font-medium mb-3 flex items-center gap-2 uppercase tracking-widest text-[10px]">
                       消費者公約
                    </h4>
                    <p className="text-gray-300 text-sm leading-relaxed">
                       惡意棄單行為經查證屬實者，消費者同樣將面臨 <span className="text-white font-bold uppercase underline decoration-emerald-500/50">終身黑名單</span> 限制。請共同珍惜宜蘭這片淨土與優質的住宿與經營環境。
                    </p>
                 </div>
              </div>
           </div>
        </div>

        <div className="bg-emerald-500/5 border border-emerald-500/20 p-8 rounded-[2rem] text-left">
          <h3 className="text-xl font-bold mb-6 text-emerald-400">致 所有業者</h3>
          <p className="text-gray-300 leading-relaxed text-sm md:text-base">
            「我們使用最新科技精準導流系統幫您對接優質客源.不只留住客源流向更廣大開發新客源並提供全方位的資訊防護,我們提供旅客與業者即時對話框使消費者更方便了解住宿內容與細節,也可以完整輸入業者資訊提供讓AI辨識讓AI幫你回答使你更方便管理,本平台更會利用google生態系統來做廣告投放使增加平台曝光率~以上提供所有服務~只收取訂單確認收取那訂金(及手續費)並負責後續消費者與業者之間所有問題(依平台訂定合約內容)在此本平台提供優良環境與所有科技系統希望業者大家共同來維繫(宜蘭是個有溫度的好名聲)」
          </p>
        </div>
      </div>
    </div>
  </section>
);

export default AISentinelPolicy;
