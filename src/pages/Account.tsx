import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { SiteHeader } from '../components/Layout';
import { FakeQr } from '../components/Art';
import { IconCheck, IconHeart, IconLogout, IconMail, IconTicket, IconUser } from '../components/Icons';
import { formatDateLong, getAuditorium, getCinema, getFilm, getShowtime } from '../data/catalog';
import { TICKET_LABEL, euro, useStore, type Order } from '../state/store';
import { BRAND } from '../brand';
import { buildSeatPlan } from '../data/seatplan';
import { fetchCustomerWallet, resetWallet, type CustomerWallet } from '../data/customer';

function seatText(o: Order) {
  const rows = new Map<number, (number | string)[]>();
  const show = getShowtime(o.showId);
  const plan = show ? buildSeatPlan(show, getAuditorium(show.auditoriumId)) : null;
  o.seats.forEach((id) => {
    const seat = plan?.seats.find((s) => s.id === id);
    const [r, n] = seat ? [seat.row, seat.label ?? seat.number] : id.split('-').map(Number);
    rows.set(r as number, [...(rows.get(r as number) ?? []), n]);
  });
  return [...rows.entries()].map(([r, ns]) => `Reihe ${r}, Sitz ${ns.join(', ')}`).join(' · ');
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
          {o.voucher && <><span className="voucher-used">Gutschein „{o.voucher.title}“ eingelöst: −{euro(o.voucher.discount)}</span><br /></>}
          {o.loyalty && <>PLUS-Punkte: +{o.loyalty.earned} (Status {o.loyalty.tier}, Stand {o.loyalty.pointsAfter})<br /></>}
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

function PlusCard({ wallet }: { wallet: CustomerWallet | null }) {
  const l = wallet?.loyalty;
  return (
    <div className="acc-plus">
      <div className="logo">P</div>
      <div>
        <h2>{BRAND} PLUS Bonusprogramm</h2>
        {l ? (
          <p>Status <b>{l.tier.name}</b> · {l.points} Punkte{l.nextTier ? ` · noch ${l.nextTier.minPoints - l.points} Punkte bis ${l.nextTier.name}` : ''}.</p>
        ) : (
          <p>Dein Status wird geladen …</p>
        )}
        <span className="more">MEHR INFOS</span>
      </div>
    </div>
  );
}

export default function MyAccount() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { orders, currentUser, logout } = useStore();
  const newId = params.get('order');
  const newOrder = orders.find((o) => o.id === newId);
  const [wallet, setWallet] = useState<CustomerWallet | null>(null);
  const [walletKey, setWalletKey] = useState(0);
  const email = currentUser?.email;
  useEffect(() => {
    if (!email) return;
    let live = true;
    fetchCustomerWallet(email).then((w) => live && setWallet(w));
    return () => { live = false; };
  }, [email, walletKey, orders.length]);

  const mine = currentUser ? orders.filter((o) => o.customer.email === currentUser.email) : newOrder ? [newOrder] : [];
  const next = mine
    .map((o) => ({ o, show: getShowtime(o.showId) }))
    .filter((x) => x.show)
    .sort((a, b) => `${a.show!.date} ${a.show!.time}`.localeCompare(`${b.show!.date} ${b.show!.time}`))[0];

  const successBanner = newOrder && (
    <div className="success">
      <IconCheck size={18} />
      <div>
        <b>Vielen Dank für Deine Bestellung!</b><br />
        Deine Buchungsbestätigung mit den Tickets wurde an <b>{newOrder.customer.email}</b> gesendet.
        {' '}<Link to={`/mail/${newOrder.id}`} style={{ textDecoration: 'underline' }}>E-Mail ansehen</Link>
      </div>
    </div>
  );

  return (
    <div className="acc-page">
      <SiteHeader cityName="Aachen" onCityClick={() => navigate('/aachen/programm')} />
      <div className="account">
        {successBanner}
        {currentUser ? (
          <>
            <div className="acc-top">
              <div className="acc-welcome">
                <h3>Hallo {currentUser.email.split('@')[0]}!</h3>
                <p>Willkommen in deinem Login-Bereich von <b>MEIN {BRAND.toUpperCase()} Account</b>. Hier findest du alles rund um deinen Account und kannst deine Daten verwalten.</p>
                <h4><IconTicket size={20} /> Deine nächste Vorstellung</h4>
                {next ? (
                  <div className="acc-next">
                    <div>
                      <b>{getFilm(next.show!.filmId).title} ({next.show!.format})</b><br />
                      {formatDateLong(next.show!.date)}, {next.show!.time} Uhr<br />
                      {getCinema(next.show!.cinemaId).name} · Saal {getAuditorium(next.show!.auditoriumId).name}<br />
                      {seatText(next.o)}
                    </div>
                    <div className="qr"><FakeQr value={next.o.bookingNumber} size={96} /></div>
                  </div>
                ) : (
                  <>
                    <p>Du hast aktuell keine Vorstellung gebucht, aber wir sind sehr sicher, dass du in unserem Programm fündig wirst.</p>
                    <Link className="acc-btn" to="/aachen/programm">JETZT PROGRAMM ANSCHAUEN</Link>
                  </>
                )}
              </div>
              <div className="acc-side">
                <nav className="acc-nav">
                  <a href="#historie"><IconTicket size={20} /> Buchungshistorie</a>
                  <span><IconMail size={20} /> Newsletter</span>
                  <span><IconUser size={20} /> Accountinformationen</span>
                </nav>
                <button className="acc-btn acc-logout" onClick={() => { logout(); navigate('/aachen/programm'); }}>AUSLOGGEN <IconLogout size={16} /></button>
                <PlusCard wallet={wallet} />
              </div>
            </div>
            <section className="acc-section" id="historie">
              <h2>Buchungshistorie</h2>
              {mine.length === 0 ? <p>Du hast noch keine Buchungen.</p> : mine.map((o) => <OrderCard key={o.id} o={o} />)}
            </section>
            <section className="acc-section" id="gutscheine">
              <h2>Deine Gutscheine</h2>
              {!wallet ? <p>Gutscheine werden geladen …</p> : wallet.vouchers.length === 0 ? (
                <p>Du hast aktuell keine Gutscheine.</p>
              ) : (
                <div className="mv-list" style={{ maxWidth: 686 }}>
                  {wallet.vouchers.map((v) => (
                    <div key={v.id} className="mv-card" style={{ cursor: 'default' }}>
                      <span className="mv-pct">−{Math.round(v.ticketDiscount * 100)} %</span>
                      <span className="mv-body">
                        <b>{v.title}</b>
                        <span>{v.description}</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {wallet && wallet.vouchers.length < 2 && (
                <button className="btn-outline" style={{ marginTop: 14 }} onClick={() => { resetWallet(currentUser.email); setWalletKey((k) => k + 1); }}>
                  Prototyp: Gutscheine zurücksetzen
                </button>
              )}
            </section>
            <section className="acc-section">
              <h2>Deine Merkliste</h2>
              <p>Hier findest du deine gemerkten Filme.</p>
              <p>Vergib ein rotes Herz auf dem Filmplakat und deine Lieblingsfilme sind hier für dich hinterlegt.</p>
              <div className="acc-heart"><IconHeart size={28} /></div>
            </section>
          </>
        ) : newOrder ? (
          <section className="acc-section">
            <h2>Deine Buchung</h2>
            <p style={{ marginBottom: 16 }}>Du hast als Gast gebucht. Lege ein Konto an, um Deine Buchungen hier zu verwalten.</p>
            <OrderCard o={newOrder} />
          </section>
        ) : (
          <div className="acc-welcome" style={{ maxWidth: 686 }}>
            <h3>Anmelden</h3>
            <p>Melde dich an, um Deine Buchungen zu sehen.</p>
            <Link className="acc-btn" to="/auth" state={{ returnTo: '/my-account' }}>ANMELDEN</Link>
          </div>
        )}
      </div>
    </div>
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
            <span className="wordmark" style={{ fontSize: 24 }}>{BRAND}</span>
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
                {o.voucher && (
                  <tr><td style={{ ...td, color: '#1a8a3a' }}>Gutschein „{o.voucher.title}“ ({o.voucher.code})</td><td style={{ ...td, textAlign: 'right', color: '#1a8a3a' }}>−{euro(o.voucher.discount)}</td></tr>
                )}
                <tr><td style={{ ...td, fontWeight: 800, borderBottom: 'none' }}>Gesamtsumme (inkl. MwSt.)</td><td style={{ ...td, textAlign: 'right', fontWeight: 800, borderBottom: 'none' }}>{euro(o.total)}</td></tr>
              </tbody>
            </table>
            <p style={{ fontSize: 13, color: '#666', marginTop: 24 }}>
              Bezahlt mit: {o.payment === 'kreditkarte' ? 'Kreditkarte' : o.payment === 'paypal' ? 'PayPal' : 'Wero'}.
              {o.items.length > 0 && ' Deine Snacks & Getränke erhältst du an der Theke gegen Vorlage des QR-Codes.'}
              {o.loyalty && ` Mit dieser Buchung hast du ${o.loyalty.earned} PLUS-Punkte gesammelt (Status ${o.loyalty.tier}, neuer Stand: ${o.loyalty.pointsAfter} Punkte).`}
            </p>
            <p style={{ fontSize: 13, color: '#666' }}>Viel Spaß im Kino!</p>
          </div>
        </div>
      </div>
    </div>
  );
}
