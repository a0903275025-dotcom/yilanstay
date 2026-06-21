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
        <div className="flex flex-col min-h-screen">
          <div className="flex-grow">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/admin" element={<AdminLogin />} />
              <Route path="/control-center" element={<AdminLogin />} />
              <Route path="/merchant" element={<MerchantPanel />} />
              <Route path="/pay" element={<PaymentPage />} />
              <Route path="/boss-3493476" element={<AdminLogin forceBoss={true} />} />
              <Route path="/super_admin_panel" element={<AdminLogin forceBoss={true} />} />
            </Routes>
          </div>
          <Footer />
        </div>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
