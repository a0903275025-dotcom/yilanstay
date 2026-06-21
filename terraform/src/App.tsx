import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Home from './pages/Home';
import AdminLogin from './pages/AdminLogin';
import MerchantPanel from './pages/MerchantPanel';
import PaymentPage from './pages/PaymentPage';
import Footer from './components/Footer';

function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        {/* 用 flex 確保 Footer 永遠被推到畫面最底部 */}
        <div className="flex flex-col min-h-screen">

          {/* 上半部：網頁主要內容 */}
          <div className="flex-grow">
            <Routes>
              {/* 星空旗艦首頁 */}
              <Route path="/" element={<Home />} />
              
              {/* 總管理台 / 身分驗證中心 */}
              <Route path="/admin" element={<AdminLogin />} />
              <Route path="/control-center" element={<AdminLogin />} />
              
              {/* 業者後台 */}
              <Route path="/merchant" element={<MerchantPanel />} />

              {/* 【統帥指令】10% 預約金收割位 */}
              <Route path="/pay" element={<PaymentPage />} />

              {/* 【統帥直通門】總指揮部 */}
              <Route path="/boss-3493476" element={<AdminLogin forceBoss={true} />} />
              <Route path="/super_admin_panel" element={<AdminLogin forceBoss={true} />} />
            </Routes>
          </div>

          {/* 下半部：【統帥指令】合規金流與法規聲明 */}
          <Footer />

        </div>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;