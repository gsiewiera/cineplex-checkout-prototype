import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { SiteHeader } from '../components/Layout';
import { FakeQr } from '../components/Art';
import { IconCheck } from '../components/Icons';
import { formatDateLong, getAuditorium, getCinema, getFilm, getShowtime } from '../data/catalog';
import { TICKET_LABEL, euro, useStore, type Order } from '../state/store';

function seatText(o: Order) {
  const rows = new Map<number, number[]>();
  o.seats.forEach((id) => {
    const [r, n] = id.split('-').map(Number);
    rows.set(r, [...(rows.get(r) ?? []), n]);
  });
  return [...rows.entries()].map(([r, ns]) => `Reihe ${r}, Sitz ${ns.sort((a, b) => a - b).join(', ')}`).join(' · ');
}

function OrderCard({ o }: { o: Order }) {
  const show = getShowtime(o.showId);
  if (!show) return null;
  const film = getFilm(show.filmId);
  return (
    <div className="order-card">
      <div>
        <h3>{film.title} ({show.format})</h3>
        <div className="facts">
          <b>{formatDateLong(show.date)}, {show.time} Uhr</b><br />
          {getCinema(show.cinemaId).name} · Saal {getAuditorium(show.auditoriumId).name}<br />
          {seatText(o)}<br />
          {o.tickets.map((t) => `${t.qty}x ${TICKET_LABEL[t.type]}`).join(', ')}
          {o.items.length > 0 && <> · {o.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}</>}<br />
          Buchungsnummer: <b>{o.bookingNumber}</b> · Gesamt: <b>{euro(o.total)}</b>
        </div>
        <div className="actions">
          <Link className="btn-outline" to={`/mail/${o.id}`}>Bestätigungs-E-Mail ansehen</Link>
        </div>
      </div>
      <div className="qr"><FakeQr value={o.bookingNumber} /></div>
    </div>
  );
}

export default function MyAccount() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { orders, session, currentUser, logout } = useStore();
  const newId = params.get('order');
  const newOrder = orders.find((o) => o.id === newId);

  const mine = currentUser ? orders.filter((o) => o.customer.email === currentUser.email) : newOrder ? [newOrder] : [];

  return (
    <>
      <SiteHeader cityName="Aachen" onCityClick={() => navigate('/aachen/programm')} />
      <div className="account">
        <h1>Mein Konto</h1>
        {newOrder && (
          <div className="success">
            <IconCheck size={18} />
            <div>
              <b>Vielen Dank für Deine Bestellung!</b><br />
              Deine Buchungsbestätigung mit den Tickets wurde an <b>{newOrder.customer.email}</b> gesendet.
              {' '}<Link to={`/mail/${newOrder.id}`} style={{ textDecoration: 'underline' }}>E-Mail ansehen</Link>
            </div>
          </div>
        )}
        {!session && !newOrder ? (
          <div className="panel" style={{ minHeight: 0, maxWidth: 460, position: 'static' }}>
            <h2>Anmelden</h2>
            <p className="hint" style={{ marginBottom: 20 }}>Melde dich an, um Deine Buchungen zu sehen.</p>
            <Link className="btn-primary" to="/auth" state={{ returnTo: '/my-account' }}>Anmelden</Link>
          </div>
        ) : (
          <div className="acc-grid">
            <nav className="acc-nav">
              <span className="on" style={{ padding: '10px 12px', borderRadius: 6, fontWeight: 700, fontSize: 14 }}>Meine Buchungen</span>
              <span style={{ padding: '10px 12px', fontSize: 14, fontWeight: 700, opacity: .6 }}>Persönliche Daten</span>
              <span style={{ padding: '10px 12px', fontSize: 14, fontWeight: 700, opacity: .6 }}>Cineplex PLUS{currentUser?.plusMember ? ` · ${currentUser.plusPoints} Punkte` : ''}</span>
              <Link to="/" style={{ padding: '10px 12px', fontSize: 14, fontWeight: 700 }}>Zum Programm</Link>
              {session && <button onClick={() => { logout(); navigate('/'); }}>Abmelden</button>}
            </nav>
            <div>
              {currentUser && (
                <div className="kv" style={{ marginBottom: 20 }}>
                  <span>Name</span><b>{currentUser.firstName} {currentUser.lastName}</b>
                  <span>E-Mail</span><span>{currentUser.email}</span>
                </div>
              )}
              {!currentUser && newOrder && (
                <p className="hint" style={{ marginBottom: 16 }}>Du hast als Gast gebucht. Lege ein Konto an, um Deine Buchungen hier zu verwalten.</p>
              )}
              {mine.length === 0 ? <p className="hint">Noch keine Buchungen.</p> : mine.map((o) => <OrderCard key={o.id} o={o} />)}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/** Rendered confirmation e-mail inside a simple mock mail client. */
export function MailPreview() {
  const { orderId = '' } = useParams();
  const { orders, mails } = useStore();
  const o = orders.find((x) => x.id === orderId);
  const mail = mails.find((m) => m.orderId === orderId);
  if (!o || !mail) return <div className="mail-wrap"><div className="mail-client">E-Mail nicht gefunden.</div></div>;
  const show = getShowtime(o.showId)!;
  const film = getFilm(show.filmId);
  const cinema = getCinema(show.cinemaId);
  const td: React.CSSProperties = { padding: '6px 0', borderBottom: '1px solid #eee', fontSize: 14 };

  return (
    <div className="mail-wrap">
      <div className="mail-client">
        <div style={{ marginBottom: 12 }}><Link to={`/my-account?order=${o.id}`} style={{ color: '#3a7fd0', fontSize: 14 }}>← Zurück zu Mein Konto</Link></div>
        <div className="mail-meta">
          <span className="mock">Simulierte E-Mail</span>
          <div><b>Von:</b> Kino Tickets &lt;tickets@example.com&gt;</div>
          <div><b>An:</b> {mail.to}</div>
          <div><b>Betreff:</b> {mail.subject}</div>
          <div style={{ color: '#888' }}>{new Date(mail.sentAt).toLocaleString('de-DE')}</div>
        </div>
        <div className="mail-body">
          <div style={{ background: '#dc1900', padding: '18px 28px' }}>
            <span className="wordmark" style={{ fontSize: 24 }}>Cineplex</span>
          </div>
          <div style={{ padding: '26px 32px' }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 22 }}>Hallo {o.customer.firstName},</h2>
            <p style={{ fontSize: 15, lineHeight: 1.5 }}>vielen Dank für Deine Buchung! Hier sind Deine Tickets. Bitte zeige den QR-Code beim Einlass vor.</p>
            <div style={{ display: 'flex', gap: 24, alignItems: 'center', background: '#f6f6f6', borderRadius: 6, padding: 20, margin: '20px 0' }}>
              <FakeQr value={o.bookingNumber} size={140} />
              <div style={{ fontSize: 14, lineHeight: 1.6 }}>
                <div style={{ fontSize: 18, fontWeight: 800 }}>{film.title} ({show.format})</div>
                {formatDateLong(show.date)}, {show.time} Uhr<br />
                {cinema.name}, Saal {getAuditorium(show.auditoriumId).name}<br />
                {seatText(o)}<br />
                Buchungsnummer: <b>{o.bookingNumber}</b>
              </div>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                {o.tickets.map((t) => (
                  <tr key={t.type}><td style={td}>{t.qty}x {TICKET_LABEL[t.type]}</td><td style={{ ...td, textAlign: 'right' }}>{euro(t.unitPrice * t.qty)}</td></tr>
                ))}
                {o.items.map((i) => (
                  <tr key={i.key}><td style={td}>{i.qty}x {i.name}{i.detail ? <><br /><span style={{ color: '#777', fontSize: 12 }}>{i.detail}</span></> : null}</td><td style={{ ...td, textAlign: 'right' }}>{euro(i.unitPrice * i.qty)}</td></tr>
                ))}
                <tr><td style={{ ...td, fontWeight: 800, borderBottom: 'none' }}>Gesamtsumme (inkl. MwSt.)</td><td style={{ ...td, textAlign: 'right', fontWeight: 800, borderBottom: 'none' }}>{euro(o.total)}</td></tr>
              </tbody>
            </table>
            <p style={{ fontSize: 13, color: '#666', marginTop: 24 }}>
              Bezahlt mit: {o.payment === 'kreditkarte' ? 'Kreditkarte' : o.payment === 'paypal' ? 'PayPal' : 'Wero'}.
              {o.items.length > 0 && ' Deine Snacks & Getränke erhältst du an der Theke gegen Vorlage des QR-Codes.'}
            </p>
            <p style={{ fontSize: 13, color: '#666' }}>Viel Spaß im Kino!</p>
          </div>
        </div>
      </div>
    </div>
  );
}
