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
import { PUBLIC_DEMO } from './brand';
import { DATA_SOURCE, LIVE, LIVE_LABEL, LSI_TEST, loadLive, setDataSource, type DataSource } from './data/live';
import { deleteOrder } from './data/lsiOrder';

// Optional: load the licensed Proxima Nova from an Adobe Fonts kit (set VITE_ADOBE_FONTS_KIT=xxxxxxx).
const kit = import.meta.env.VITE_ADOBE_FONTS_KIT as string | undefined;
if (kit) {
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = `https://use.typekit.net/${kit}.css`;
  document.head.appendChild(l);
}

/**
 * Prototype only: starts the whole flow from scratch (logged out, no booking, no orders,
 * vouchers and points back to the start). Registered accounts are kept so they can log in again.
 */
async function freshStart() {
  // an open basket on the LSI test server is deleted first, so its seats are released
  await Promise.race([deleteOrder(), new Promise((r) => setTimeout(r, 3000))]);
  const KEY = 'kino-prototype-state-v1';
  let users: unknown[] | undefined;
  try { users = JSON.parse(localStorage.getItem(KEY) || '{}').users; } catch { /* ignore */ }
  localStorage.removeItem(KEY);
  if (users?.length) localStorage.setItem(KEY, JSON.stringify({ users, session: null, booking: null, orders: [], mails: [] }));
  localStorage.removeItem('kino-prototype-wallet-v1');
  sessionStorage.clear();
  window.location.href = `${import.meta.env.BASE_URL}aachen/programm`;
}

/** Switches between the demo catalogue and the read-only Helios data and starts afresh. */
async function switchData(mode: DataSource) {
  await Promise.race([deleteOrder(), new Promise((r) => setTimeout(r, 3000))]);
  setDataSource(mode);
  void freshStart();
}

const banner = PUBLIC_DEMO && (
  <div className="demo-banner">
    PROTOTYP LSI – keine echte Kinoseite. Es werden keine Zahlungen ausgeführt und keine Daten übertragen.
    <span className="demo-src">
      Daten:
      {([['demo', 'Demo'], ['helios', 'Helios live (nur Lesen)'], ['lsitest', 'LSI Test (live)']] as [DataSource, string][]).map(([m, l]) => (
        <button key={m} className={DATA_SOURCE === m ? 'on' : ''} onClick={() => DATA_SOURCE !== m && switchData(m)}>{l}</button>
      ))}
    </span>
    <button className="demo-reset" onClick={() => void freshStart()}>↻ Neue Sitzung</button>
  </div>
);

const root = createRoot(document.getElementById('root')!);

function renderApp() {
  root.render(

  <StrictMode>
    <StoreProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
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
      {banner}
    </StoreProvider>
  </StrictMode>,
);
}

if (LIVE) {
  root.render(<div className="helios-loading">{LIVE_LABEL}: Programm wird geladen …{banner}</div>);
  loadLive()
    .then(renderApp)
    .catch((e) => {
      root.render(
        <div className="helios-loading">
          <p>Die Daten von {LIVE_LABEL} konnten nicht geladen werden ({String(e?.message ?? e)}).</p>
          {LSI_TEST && <p>Der LSI-Testserver ist nur aus dem LSI-Netz (Büro oder VPN) erreichbar.</p>}
          <button className="demo-reset" onClick={() => switchData('demo')}>Zurück zu den Demo-Daten</button>
        </div>,
      );
    });
} else {
  renderApp();
}
