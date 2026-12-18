import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { IconSpinner } from '../components/Icons';
import { getFilm } from '../data/catalog';
import { euro, ticketPrice, useStore, type TicketType } from '../state/store';
import { useBookingGuard, useSeatInfo } from './guards';
import type { PendingPayment } from './Cart';
import { redeemVoucher } from '../data/customer';
import { LSI_TEST } from '../data/live';
import { deleteOrder } from '../data/lsiOrder';

const METHOD_LABEL = { wero: 'Wero', kreditkarte: 'Kreditkarte (3-D Secure)', paypal: 'PayPal' } as const;

/** Simulated payment provider page. No money is moved. */
export default function Payment() {
  const { showId = '' } = useParams();
  const navigate = useNavigate();
  const { booking, placeOrder } = useStore();
  const ok = useBookingGuard(showId);
  const info = useSeatInfo();
  const [busy, setBusy] = useState(false);
  const raw = sessionStorage.getItem('pending-payment');
  const pending = raw ? (JSON.parse(raw) as PendingPayment) : null;

  if (!ok || !booking || !info || !pending) return null;
  const film = getFilm(info.show.filmId);

  const confirm = () => {
    setBusy(true);
    setTimeout(() => {
      const order = placeOrder({
        showId: booking.showId,
        seats: booking.seats,
        tickets: (['normal', 'handicap'] as TicketType[])
          .filter((t) => booking.tickets[t] > 0)
          .map((t) => ({ type: t, qty: booking.tickets[t], unitPrice: ticketPrice(t, info.priceOpts) })),
        items: booking.items,
        total: pending.total ?? info.total,
        payment: pending.method,
        customer: pending.customer,
        voucher: pending.voucher ?? null,
        loyalty: pending.loyalty ?? null,
      });
      // LSI Test: no payment is ever started on the server; the basket is deleted (seats released).
      if (LSI_TEST) void deleteOrder();
      else if (!pending.customer.guest) void redeemVoucher(pending.customer.email, pending.voucher?.id ?? null, pending.loyalty?.earned ?? 0);
      sessionStorage.removeItem('pending-payment');
      // After payment the user is redirected to "My Account" (as on the live system).
      navigate(`/my-account?order=${order.id}`, { replace: true });
    }, 1600);
  };

  return (
    <div className="psp">
      <div className="box">
        <div className="mock">Simulation – es findet keine echte Zahlung statt.{LSI_TEST ? ' Die Testbestellung wird danach auf dem LSI-Testserver gelöscht.' : ''}</div>
        <h2>{METHOD_LABEL[pending.method]}</h2>
        <div style={{ color: '#6b7280', fontSize: 14 }}>Zahlung an Kino Buchung · {film.title}</div>
        <div className="amt">{euro(pending.total ?? info.total)}</div>
        <div className="row"><span>Bestellung</span><span>{booking.seats.length} Ticket(s){booking.items.length ? ` + ${booking.items.reduce((s, i) => s + i.qty, 0)} Snack(s)` : ''}</span></div>
        {pending.voucher && <div className="row"><span>Gutschein</span><span>{pending.voucher.title} (−{euro(pending.voucher.discount)})</span></div>}
        <div className="row"><span>E-Mail</span><span>{pending.customer.email}</span></div>
        <button onClick={confirm} disabled={busy}>
          {busy ? <><IconSpinner /> Zahlung wird verarbeitet …</> : 'Zahlung bestätigen'}
        </button>
        <button className="cancel" disabled={busy} onClick={() => navigate(`/checkout/${info.show.cinemaId}/${info.show.id}/cart`)}>
          Abbrechen und zurück zum Shop
        </button>
      </div>
    </div>
  );
}
