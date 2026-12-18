import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { IconAlarm, IconChevronLeft, IconClose, IconInfo, IconPin, IconSearch, IconUser, IconWarning, IconClock } from './Icons';
import { useStore } from '../state/store';
import { BRAND, PUBLIC_DEMO } from '../brand';
import { LIVE, LIVE_CITY, LIVE_LABEL, LSI_TEST } from '../data/live';

export function Wordmark({ className = '' }: { className?: string }) {
  return <span className={`wordmark ${className}`}>{BRAND}</span>;
}


/** Public website header (yellow notice, red brand bar, main nav). */
export function SiteHeader({ cityName, onCityClick }: { cityName: string; onCityClick: () => void }) {
  const { currentUser } = useStore();
  return (
    <header>
      <div className="notice">
        <div className="wrap inner">
          <IconWarning />
          {LIVE ? (
            <div>
              {LSI_TEST ? (
                <>
                  <b>Testmodus LSI Test ({LIVE_CITY}): Programm, Saalbelegung, Preise, Warenkorb, Snacks, Login und Gutscheine live vom LSI-Testserver.</b>
                  Plätze werden auf dem Testserver wirklich reserviert. Die Zahlung bleibt simuliert, danach wird der Warenkorb wieder freigegeben.
                </>
              ) : (
                <>
                  <b>Testmodus: Programm, Saalbelegung und Ticketpreise live aus der {LIVE_LABEL}-API ({LIVE_CITY}), nur Lesen.</b>
                  Snacks, Gutscheine und Zahlung bleiben simuliert. Es wird nichts bei {LIVE_LABEL} reserviert oder gebucht.
                </>
              )}
            </div>
          ) : (
            <div>
              <b>Das Programm aus Alsdorf wird jetzt auch in Aachen angezeigt!</b>
              Um keine Fehlbuchungen vorzunehmen, achtet beim Buchen unbedingt auf den richtigen Kinostandort in der Vorstellungskachel!
            </div>
          )}
        </div>
      </div>
      <div className="brandbar">
        <div className="wrap inner">
          <Link to="/"><Wordmark /></Link>
          {!PUBLIC_DEMO && <><span className="sub-brand">CAPITOL</span>
          <span className="sub-brand script">Eden</span></>}
          <button className="city" onClick={onCityClick}>
            <IconPin /> Deine Stadt: {cityName}
          </button>
        </div>
      </div>
      <nav className="wrap mainnav">
        <ul>
          <li>Home</li>
          <li>Previews &amp; Events</li>
          <li>Infos &amp; Preise</li>
          <li><span className="pill-programm"><IconClock /> Programm</span></li>
          <li>{BRAND} PLUS</li>
          <li>Gutscheine</li>
        </ul>
        <div className="tools">
          <IconSearch />
          <Link to="/my-account" title={currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Anmelden'}><IconUser /></Link>
        </div>
      </nav>
    </header>
  );
}

function fmtTimer(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Red checkout header + payment footer, shared by all booking steps. */
export function CheckoutLayout({
  cinemaName,
  onBack,
  children,
}: {
  cinemaName: string;
  onBack?: () => void;
  children: ReactNode;
}) {
  const { remainingSeconds, cancelBooking } = useStore();
  const navigate = useNavigate();
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (remainingSeconds === 0) setExpired(true);
  }, [remainingSeconds]);

  const close = () => {
    cancelBooking();
    navigate('/');
  };

  return (
    <>
      <div className="co-header">
        <div className="inner">
          {onBack && (
            <button className="back" onClick={onBack} aria-label="Zurück"><IconChevronLeft /></button>
          )}
          <span className="loc"><IconPin size={18} /> {cinemaName}</span>
          {remainingSeconds !== null && remainingSeconds > 0 && (
            <span className="timer"><IconAlarm /> {fmtTimer(remainingSeconds)}</span>
          )}
          <button className="close" onClick={close} aria-label="Buchung abbrechen"><IconClose /></button>
        </div>
      </div>
      <main className="co-main">{children}</main>
      <CheckoutFooter />
      {expired && (
        <div className="drawer-backdrop" style={{ display: 'grid', placeItems: 'center' }}>
          <div className="panel" style={{ minHeight: 0, width: 420, position: 'static' }}>
            <h2><IconInfo size={20} /> Zeit abgelaufen</h2>
            <p className="hint" style={{ marginBottom: 24 }}>
              Deine Reservierung ist abgelaufen. Die Plätze wurden wieder freigegeben.
            </p>
            <button className="btn-primary" onClick={close}>Zurück zum Programm</button>
          </div>
        </div>
      )}
    </>
  );
}

export function PayLogos() {
  return (
    <>
      <span className="wero">WERO</span>
      <span className="visa">VISA</span>
      <span className="mc" />
      <span className="amex">AMEX</span>
      <span className="pp">PayPal</span>
    </>
  );
}

export function CheckoutFooter() {
  return (
    <footer className="co-main"><div className="co-footer">
      <h4>Zahlungsmittel</h4>
      <div className="paylogos"><PayLogos /></div>
      <div className="links">
        <span>Impressum</span>
        <span>Datenschutz</span>
        <span>AGB</span>
        <span>Copyright © Prototyp {new Date().getFullYear()}</span>
      </div>
    </div></footer>
  );
}

export function Toast({ text, onClose }: { text: string; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [text, onClose]);
  return (
    <div className="toast" role="status">
      <IconInfo size={18} /> {text}
      <button onClick={onClose} aria-label="Schließen"><IconClose size={18} /></button>
    </div>
  );
}
