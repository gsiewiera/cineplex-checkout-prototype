import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { CheckoutLayout } from '../components/Layout';
import { IconBag, IconCamera, IconCheck, IconChevronRight, IconFilm, IconSpinner, IconTicket, IconUserOutline } from '../components/Icons';
import { formatDateLong, getAuditorium, getCinema, getFilm } from '../data/catalog';
import { MEMBER_TICKET_DISCOUNT, TICKET_LABEL, euro, ticketPrice, useStore, type PaymentMethod, type TicketType } from '../state/store';
import { useBookingGuard, useSeatInfo } from './guards';
import { BRAND, PUBLIC_DEMO, TEST_CARD } from '../brand';
import { fetchCustomerWallet, pointsFor, type CustomerWallet, type Voucher } from '../data/customer';
import { LSI_TEST } from '../data/live';
import { applyVoucher, fetchLsiWallet, removeVoucher, useLsiOrder } from '../data/lsiOrder';

export interface PendingPayment {
  method: PaymentMethod;
  customer: { firstName: string; lastName: string; email: string; guest: boolean };
  total: number;
  voucher: { id: string; code: string; title: string; discount: number } | null;
  loyalty: { tier: string; earned: number; pointsAfter: number } | null;
}

const emailOk = (s: string) => /^\S+@\S+\.\S+$/.test(s);

export default function Cart() {
  const { showId = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { booking, session, currentUser } = useStore();
  const recalc = location.state as { recalculated?: boolean; prevTotal?: number } | null;
  const [recalcOpen, setRecalcOpen] = useState(!!recalc?.recalculated);
  const ok = useBookingGuard(showId);
  const info = useSeatInfo();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', email2: '' });
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [card, setCard] = useState({ number: '', holder: '', exp: '', cvc: '' });
  const [agb, setAgb] = useState(false);
  const [newsletter, setNewsletter] = useState(false);
  const [voucher, setVoucher] = useState('');
  const [voucherMsg, setVoucherMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [wallet, setWallet] = useState<CustomerWallet | null>(null);
  const [walletError, setWalletError] = useState(false);
  const [localChosen, setChosen] = useState<Voucher | null>(null);
  const lsi = useLsiOrder();
  const userEmail = session?.kind === 'user' ? currentUser?.email ?? null : null;

  // Vouchers and loyalty status are loaded from the customer account right away.
  useEffect(() => {
    if (!userEmail) return;
    let live = true;
    setWallet(null);
    (LSI_TEST ? fetchLsiWallet() : fetchCustomerWallet(userEmail)).then((w) => live && setWallet(w)).catch(() => live && setWalletError(true));
    return () => { live = false; };
  }, [userEmail]);

  if (!ok || !booking || !info) return null;
  const { show, seats } = info;
  const film = getFilm(show.filmId);
  const cinema = getCinema(show.cinemaId);
  const auditorium = getAuditorium(show.auditoriumId);
  const isGuest = session?.kind !== 'user' || !currentUser;

  const errors = {
    firstName: !form.firstName.trim() ? 'Bitte gib deinen Vornamen ein.' : '',
    lastName: !form.lastName.trim() ? 'Bitte gib deinen Namen ein.' : '',
    email: !emailOk(form.email) ? 'Bitte gib eine gültige E-Mail-Adresse ein.' : '',
    email2: form.email2 !== form.email || !form.email2 ? 'Die E-Mail-Adressen stimmen nicht überein.' : '',
  };
  // LSI Test: the server order is the source of truth (prices, vouchers, fees, points).
  const lsiOrder = LSI_TEST ? lsi.order : null;
  const lsiVoucherNo = lsiOrder?.screeningItems.find((x) => x.voucherNumber)?.voucherNumber ?? null;
  const lsiVoucherItem = lsiOrder?.screeningItems.find((x) => x.voucherNumber);
  const chosen: Voucher | null = LSI_TEST
    ? lsiVoucherNo
      ? wallet?.vouchers.find((v) => v.code === lsiVoucherNo) ?? { id: lsiVoucherNo, code: lsiVoucherNo, title: lsiVoucherItem?.voucherName || lsiVoucherNo, description: '', ticketDiscount: 0, validUntil: '', source: '' }
      : null
    : localChosen;
  const lsiTicketsTotal = lsiOrder ? lsiOrder.screeningItems.reduce((s, x) => s + x.price, 0) : 0;
  const lsiTicketsFull = lsiOrder ? lsiOrder.screeningItems.reduce((s, x) => s + (x.noDiscountPrice ?? x.price), 0) : 0;
  const ticketDiscount = LSI_TEST
    ? Math.max(0, Math.round((lsiTicketsFull - lsiTicketsTotal) * 100) / 100)
    : chosen ? Math.round(info.ticketsTotal * chosen.ticketDiscount * 100) / 100 : 0;
  const total = LSI_TEST ? lsiOrder?.valueToPay ?? 0 : Math.round((info.total - ticketDiscount) * 100) / 100;
  const earned = LSI_TEST ? lsiOrder?.totalEarnedPoints ?? 0 : wallet ? pointsFor(total, wallet.loyalty.tier) : 0;
  const pickVoucher = (v: Voucher, on: boolean) => {
    if (!LSI_TEST) return setChosen(on ? null : v);
    setVoucherMsg('');
    const run = on ? removeVoucher(show.cinemaId, v.code) : (lsiVoucherNo ? removeVoucher(show.cinemaId, lsiVoucherNo) : Promise.resolve()).then(() => applyVoucher(show.cinemaId, v.code));
    run.catch((e: Error) => setVoucherMsg(`Testserver: ${e.message}`));
  };
  const redeemTyped = () => {
    if (!LSI_TEST) return setVoucherMsg('Dieser Gutschein ist ungültig oder bereits eingelöst.');
    applyVoucher(show.cinemaId, voucher.trim())
      .then(() => setVoucher(''))
      .catch((e: Error) => setVoucherMsg(`Testserver: ${e.message}`));
  };
  const customerOk = !isGuest || Object.values(errors).every((e) => !e);
  const cardOk =
    method !== 'kreditkarte' ||
    ((PUBLIC_DEMO ? card.number.replace(/\s/g, '') === TEST_CARD : card.number.replace(/\s/g, '').length >= 15) && card.holder.trim().length > 1 && /^\d{2}\/\d{2}$/.test(card.exp) && /^\d{3,4}$/.test(card.cvc));
  const canOrder = customerOk && !!method && cardOk && agb && !busy && (!LSI_TEST || (!!lsiOrder && !lsi.busy));

  const order = () => {
    if (!canOrder || !method) return;
    setBusy(true);
    const customer = isGuest
      ? { firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim(), guest: true }
      : { firstName: currentUser!.firstName, lastName: currentUser!.lastName, email: currentUser!.email, guest: false };
    const pending: PendingPayment = {
      method,
      customer,
      total,
      voucher: chosen ? { id: chosen.id, code: chosen.code, title: chosen.title, discount: ticketDiscount } : null,
      loyalty: !isGuest && wallet ? { tier: wallet.loyalty.tier.name, earned, pointsAfter: wallet.loyalty.points + earned } : null,
    };
    sessionStorage.setItem('pending-payment', JSON.stringify(pending));
    setTimeout(() => navigate(`/checkout/${show.cinemaId}/${show.id}/payment`), 700);
  };

  const input = (k: keyof typeof form, ph: string, type = 'text') => (
    <div className="field">
      <input
        type={type}
        placeholder={ph}
        value={form[k]}
        className={touched[k] && errors[k] ? 'err' : ''}
        onChange={(e) => setForm({ ...form, [k]: e.target.value })}
        onBlur={() => setTouched({ ...touched, [k]: true })}
      />
      {touched[k] && errors[k] && <div className="msg">{errors[k]}</div>}
    </div>
  );

  const seatRows = Array.from(new Set(seats.map((s) => s.row)));

  return (
    <CheckoutLayout cinemaName={cinema.name} onBack={() => navigate(`/checkout/${show.cinemaId}/${show.id}/products`)}>
      {recalcOpen && !isGuest && (
        <div className="recalc-backdrop" role="dialog" aria-modal="true">
          <div className="recalc">
            <div className="recalc-icon"><IconCheck size={28} /></div>
            <h2>Du bist angemeldet</h2>
            <p>Deine Bestellung wurde mit deinen Kundenkonditionen neu berechnet. Plätze und Snacks bleiben unverändert.</p>
            <ul>
              <li>
                <span>Gesamtsumme</span>
                <span>{recalc?.prevTotal !== undefined && recalc.prevTotal !== total && <s>{euro(recalc.prevTotal)}</s>} <b>{euro(total)}</b></span>
              </li>
              <li><span>Kundenpreis</span><span>{LSI_TEST ? 'vom Testserver berechnet' : `−${euro(MEMBER_TICKET_DISCOUNT)} pro Ticket`}</span></li>
              <li>
                <span>Deine Gutscheine</span>
                <span>{wallet ? (wallet.vouchers.length ? `${wallet.vouchers.length} verfügbar, unten auswählen` : 'keine verfügbar') : 'werden geladen …'}</span>
              </li>
              <li>
                <span>PLUS-Punkte</span>
                <span>{wallet ? `+${earned} Punkte (Status ${wallet.loyalty.tier.name})` : 'werden geladen …'}</span>
              </li>
            </ul>
            <button className="btn-primary" onClick={() => setRecalcOpen(false)}>Weiter zur Bestellung <IconChevronRight size={14} /></button>
          </div>
        </div>
      )}
      <h1 className="co-title">Bestellübersicht</h1>
      <div className="co-grid">
        <div className="summary">
          <section className="meta-small">
            <div><IconUserOutline /> {isGuest ? 'Gast' : `Eingeloggt als: ${currentUser!.email}`}</div>
            <div><IconFilm /> Film FSK Info: fsk.de/Kinostarts</div>
          </section>
          <section>
            <h3>{film.title} ({show.format})</h3>
            <div className="fsk-big"><div>{film.fsk}</div></div>
            <div className="show-facts">
              {film.durationMin} Min,<br />
              {formatDateLong(show.date)}, {show.time} Uhr<br />
              {cinema.name}<br />
              Saal: {auditorium.name}<br />
              Reihe: {seatRows.join(', ')}<br />
              Sitz: {seats.map((s) => s.label ?? s.number).join(', ')}
            </div>
          </section>
          <section>
            <div className="voucher">
              <div className="in">
                <input placeholder="Gutschein eingeben oder scannen" value={voucher} onChange={(e) => { setVoucher(e.target.value); setVoucherMsg(''); }} />
                <IconCamera />
              </div>
              <button
                className={`btn-outline ${voucher ? '' : 'grey'}`}
                disabled={!voucher}
                onClick={redeemTyped}
              >
                Einlösen
              </button>
            </div>
            {voucherMsg && <div style={{ color: '#ff7b6b', fontSize: 12, marginTop: 6 }}>{voucherMsg}</div>}
            {!isGuest && (
              <div className="my-vouchers">
                <h4>Deine Gutscheine</h4>
                {walletError ? (
                  <div className="mv-note">Gutscheine konnten nicht geladen werden.</div>
                ) : !wallet ? (
                  <div className="mv-note"><IconSpinner size={14} /> Gutscheine werden aus deinem Konto geladen …</div>
                ) : wallet.vouchers.length === 0 ? (
                  <div className="mv-note">Du hast aktuell keine Gutscheine.</div>
                ) : (
                  <>
                    <div className="mv-note">Wähle einen Gutschein für diese Buchung. Es kann ein Gutschein pro Buchung eingelöst werden.</div>
                    <div className="mv-list">
                      {wallet.vouchers.map((v) => {
                        const on = chosen?.id === v.id;
                        return (
                          <button key={v.id} className={`mv-card${on ? ' on' : ''}`} aria-pressed={on} onClick={() => pickVoucher(v, on)} disabled={LSI_TEST && lsi.busy}>
                            <span className="mv-pct">{LSI_TEST ? '%' : `−${Math.round(v.ticketDiscount * 100)} %`}</span>
                            <span className="mv-body">
                              <b>{v.title}</b>
                              <span>{v.description}</span>
                            </span>
                            <span className="mv-state">{on ? <><IconCheck size={14} /> Eingelöst</> : 'Einlösen'}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}
            <div className="plus-banner">
              <div className="logo">P</div>
              <div>
                <b>{BRAND} PLUS Bonusprogramm{!isGuest && wallet ? ` · Status ${wallet.loyalty.tier.name}` : ''}</b>
                {!isGuest && wallet ? (
                  <p>
                    Für diese Buchung erhältst du <b className="pts">+{earned} Punkte</b>{LSI_TEST ? ' (berechnet vom Testserver)' : ` (${wallet.loyalty.tier.pointsPerEuro} Punkte pro Euro)`}.
                    Aktueller Stand: {wallet.loyalty.points} Punkte
                    {wallet.loyalty.nextTier ? `, noch ${Math.max(0, wallet.loyalty.nextTier.minPoints - wallet.loyalty.points - earned)} Punkte bis ${wallet.loyalty.nextTier.name}.` : '.'}
                  </p>
                ) : !isGuest && !walletError ? (
                  <p>Dein Status wird geladen …</p>
                ) : (
                  <p>Du nimmst noch nicht am {BRAND} PLUS Bonusprogramm teil. Melde dich in der {BRAND} App an, um alle Vorteile zu nutzen und tolle Belohnungen zu erhalten!</p>
                )}
              </div>
              <span className="btn-outline">Mehr Infos</span>
            </div>
          </section>
          {LSI_TEST ? (
            <>
              <section className="sum-block">
                <h3><IconTicket size={20} /> Deine Tickets</h3>
                {!lsiOrder && <div className="mv-note"><IconSpinner size={14} /> Warenkorb wird vom Testserver geladen …</div>}
                {lsiOrder?.screeningItems.map((x) => (
                  <div className="sum-line" key={x.id}>
                    <span>1x</span><span>{x.name ?? 'Ticket'}{x.row ? ` (Reihe ${x.row}, Platz ${x.seat})` : ''}</span>
                    <span>
                      {x.noDiscountPrice !== undefined && x.noDiscountPrice > x.price && <s className="old-price">{euro(x.noDiscountPrice)}</s>}
                      {euro(x.price)}
                    </span>
                    {x.voucherNumber && <span className="detail voucher-used">Gutschein „{x.voucherName || x.voucherNumber}“ in dieser Buchung eingelöst</span>}
                  </div>
                ))}
                <div className="dotted" />
                {ticketDiscount > 0 && <div className="subtotal discount">Rabatt <span>−{euro(ticketDiscount)}</span></div>}
                <div className="subtotal">Summe Tickets <span>{euro(lsiTicketsTotal)}</span></div>
              </section>
              {!!lsiOrder?.fbItems?.length && (
                <section className="sum-block">
                  <h3><IconBag size={20} /> Deine Snacks &amp; Getränke</h3>
                  {lsiOrder.fbItems.map((i) => (
                    <div className="sum-line" key={i.id}>
                      <span>{i.quantity}x</span><span>{i.name}</span><span>{euro(i.price * i.quantity)}</span>
                    </div>
                  ))}
                  <div className="dotted" />
                  <div className="subtotal">Summe Snacks &amp; Getränke <span>{euro(lsiOrder.fbItems.reduce((s, i) => s + i.price * i.quantity, 0))}</span></div>
                </section>
              )}
              {!!lsiOrder?.defaultExtraFees?.length && (
                <section className="sum-block">
                  {lsiOrder.defaultExtraFees.map((f, n) => (
                    <div className="sum-line" key={n}><span /><span>{f.defaultExtraFeeName}</span><span>{euro(f.defaultExtraFeePrice)}</span></div>
                  ))}
                </section>
              )}
              {lsi.error && <div className="lsi-error">Testserver: {lsi.error}</div>}
            </>
          ) : (
            <>
            <section className="sum-block">
              <h3><IconTicket size={20} /> Deine Tickets</h3>
              {(['normal', 'handicap'] as TicketType[]).filter((t) => booking.tickets[t] > 0).map((t) => (
                <div className="sum-line" key={t}>
                  <span>{booking.tickets[t]}x</span><span>{TICKET_LABEL[t]}</span>
                  <span>
                    {chosen && <s className="old-price">{euro(ticketPrice(t, info.priceOpts) * booking.tickets[t])}</s>}
                    {euro(ticketPrice(t, info.priceOpts) * booking.tickets[t] * (chosen ? 1 - chosen.ticketDiscount : 1))}
                  </span>
                  {!isGuest && <span className="detail">Kundenpreis: −{euro(MEMBER_TICKET_DISCOUNT)} pro Ticket</span>}
                  {chosen && <span className="detail voucher-used">Gutschein „{chosen.title}“ in dieser Buchung eingelöst: −{Math.round(chosen.ticketDiscount * 100)} %</span>}
                </div>
              ))}
              <div className="dotted" />
              {chosen && <div className="subtotal discount">Gutschein-Rabatt <span>−{euro(ticketDiscount)}</span></div>}
              <div className="subtotal">Summe Tickets <span>{euro(info.ticketsTotal - ticketDiscount)}</span></div>
            </section>
            {booking.items.length > 0 && (
              <section className="sum-block">
                <h3><IconBag size={20} /> Deine Snacks &amp; Getränke</h3>
                {booking.items.map((i) => (
                  <div className="sum-line" key={i.key}>
                    <span>{i.qty}x</span><span>{i.name}</span><span>{euro(i.unitPrice * i.qty)}</span>
                    {i.detail && <span className="detail">{i.detail}</span>}
                  </div>
                ))}
                <div className="dotted" />
                <div className="subtotal">Summe Snacks &amp; Getränke <span>{euro(info.itemsTotal)}</span></div>
              </section>
            )}
            </>
          )}
          <div className="grand">
            <div><b>Gesamtsumme</b><small>inkl. gesetzlicher Mehrwertsteuer</small></div>
            <b>{euro(total)}</b>
          </div>
          {LSI_TEST && <div className="mv-note">Summe vom LSI-Testserver (Bestellung {lsiOrder?.orderNumber ?? lsiOrder?.id.slice(0, 8) ?? '–'}). Es findet keine echte Zahlung statt.</div>}
        </div>

        <aside className="panel checkout">
          <h2 style={{ marginBottom: 26 }}>Überprüfe Deine Bestellung</h2>
          {isGuest ? (
            <>
              <div className="cart-login">
                <IconUserOutline />
                <div>
                  <b>Du hast ein Kundenkonto?</b>
                  <span>Melde dich an und wir berechnen deine Bestellung mit deinen Konditionen neu: Kundenpreise, Gutscheine und PLUS-Punkte.</span>
                </div>
                <button
                  className="btn-outline"
                  onClick={() => navigate('/auth', { state: { returnTo: location.pathname, reason: 'cart', prevTotal: total } })}
                >
                  Anmelden
                </button>
              </div>
              <h3>Buche als Gast</h3>
              <div className="lead">Wenn du als Gast buchst, benötigen wir folgende Daten von dir:</div>
              {input('firstName', 'Vorname')}
              {input('lastName', 'Name')}
              {input('email', 'E-Mail-Adresse', 'email')}
              {input('email2', 'E-Mail-Adresse Wiederholung', 'email')}
            </>
          ) : null}

          <h3 style={{ marginTop: 10, marginBottom: 12 }}>Zahlungsmittel wählen</h3>
          <label className="pay-option">
            <input type="radio" name="pm" checked={method === 'wero'} onChange={() => setMethod('wero')} /> Wero
            <span className="logos paylogos" style={{ margin: 0, gap: 6 }}><span className="wero" style={{ fontSize: 11 }}>WERO</span></span>
          </label>
          <label className="pay-option">
            <input type="radio" name="pm" checked={method === 'kreditkarte'} onChange={() => setMethod('kreditkarte')} /> Kreditkarte
            <span className="logos paylogos" style={{ margin: 0, gap: 6 }}><span className="visa" style={{ fontSize: 17 }}>VISA</span><span className="mc" style={{ transform: 'scale(.8)' }} /><span className="amex" style={{ transform: 'scale(.8)' }}>AMEX</span></span>
          </label>
          {method === 'kreditkarte' && (
            <div className="card-fields">
              <div className="field full"><input placeholder="Kartennummer" inputMode="numeric" value={card.number} onChange={(e) => setCard({ ...card, number: e.target.value.replace(/[^\d ]/g, '').slice(0, 23) })} /></div>
              <div className="field full"><input placeholder="Karteninhaber" value={card.holder} onChange={(e) => setCard({ ...card, holder: e.target.value })} /></div>
              <div className="field"><input placeholder="MM/JJ" value={card.exp} onChange={(e) => {
                let v = e.target.value.replace(/[^\d]/g, '').slice(0, 4);
                if (v.length > 2) v = v.slice(0, 2) + '/' + v.slice(2);
                setCard({ ...card, exp: v });
              }} /></div>
              <div className="field"><input placeholder="CVC" inputMode="numeric" value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></div>
              <div style={{ gridColumn: '1 / -1', fontSize: 11, color: '#999' }}>{PUBLIC_DEMO ? 'Demo: nur die Testkarte 4111 1111 1111 1111 wird akzeptiert (z. B. 12/30, 123). Es werden keine Daten übertragen.' : 'Prototyp: beliebige Testdaten, z. B. 4111 1111 1111 1111, 12/30, 123.'}</div>
            </div>
          )}
          <label className="pay-option">
            <input type="radio" name="pm" checked={method === 'paypal'} onChange={() => setMethod('paypal')} /> PayPal
            <span className="logos paylogos" style={{ margin: 0 }}><span className="pp" style={{ fontSize: 12 }}>PayPal</span></span>
          </label>
          <div className="sep" />
          {!isGuest && (
            <label className="agb">
              <input type="checkbox" checked={newsletter} onChange={(e) => setNewsletter(e.target.checked)} />
              <span>Ich interessiere mich für das Programm sowie für weitere Empfehlungen zu Filmen, Stars oder Genres. Diese Informationen kann ich jederzeit abbestellen.</span>
            </label>
          )}
          <label className="agb">
            <input type="checkbox" checked={agb} onChange={(e) => setAgb(e.target.checked)} />
            <span>Ich stimme den <b>AGB Online-Ticketkauf</b> zu.</span>
          </label>
          <div className="order-btn">
            <button className="btn-primary" disabled={!canOrder} onClick={order}>
              Kostenpflichtig bestellen {busy ? <IconSpinner size={14} /> : <IconChevronRight size={14} />}
            </button>
          </div>
        </aside>
      </div>
    </CheckoutLayout>
  );
}
