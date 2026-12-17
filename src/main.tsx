import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StoreProvider } from './state/store';
import Programm from './pages/Programm';
import SeatSelection from './pages/SeatSelection';
import Products from './pages/Products';
import Cart from './pages/Cart';
import Payment from './pages/Payment';
import MyAccount, { MailPreview } from './pages/Account';
import { Login, Register } from './pages/Auth';
import './styles.css';

// Optional: load the licensed Proxima Nova from an Adobe Fonts kit (set VITE_ADOBE_FONTS_KIT=xxxxxxx).
const kit = import.meta.env.VITE_ADOBE_FONTS_KIT as string | undefined;
if (kit) {
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = `https://use.typekit.net/${kit}.css`;
  document.head.appendChild(l);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/aachen/programm" replace />} />
          <Route path="/:city/programm" element={<Programm />} />
          <Route path="/checkout/:cinemaId/:showId" element={<SeatSelection />} />
          <Route path="/checkout/:cinemaId/:showId/products" element={<Products />} />
          <Route path="/checkout/:cinemaId/:showId/cart" element={<Cart />} />
          <Route path="/checkout/:cinemaId/:showId/payment" element={<Payment />} />
          <Route path="/auth" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/my-account" element={<MyAccount />} />
          <Route path="/mail/:orderId" element={<MailPreview />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </StoreProvider>
  </StrictMode>,
);
