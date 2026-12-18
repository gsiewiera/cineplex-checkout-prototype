import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAuditorium, getShowtime } from '../data/catalog';
import { buildSeatPlan } from '../data/seatplan';
import { ticketPrice, useStore } from '../state/store';

/** Sends the user back to the seat plan if there is no active booking with seats for this show. */
export function useBookingGuard(showId: string): boolean {
  const { booking } = useStore();
  const navigate = useNavigate();
  const show = getShowtime(showId);
  const ok = !!show && !!booking && booking.showId === showId && booking.seats.length > 0;
  useEffect(() => {
    if (!ok) navigate(show ? `/checkout/${show.cinemaId}/${showId}` : '/', { replace: true });
  }, [ok, navigate, show, showId]);
  return ok;
}

export function useSeatInfo() {
  const { booking, session } = useStore();
  const member = session?.kind === 'user';
  return useMemo(() => {
    if (!booking) return null;
    const show = getShowtime(booking.showId);
    if (!show) return null;
    const plan = buildSeatPlan(show, getAuditorium(show.auditoriumId));
    const seats = plan.seats.filter((s) => booking.seats.includes(s.id)).sort((a, b) => a.number - b.number);
    const loge = seats.some((s) => s.area === 'loge');
    const priceOpts = { loge, format: show.format, ultimate: show.label === 'ULTIMATE', member, showId: show.id };
    const ticketsTotal =
      ticketPrice('normal', priceOpts) * booking.tickets.normal + ticketPrice('handicap', priceOpts) * booking.tickets.handicap;
    const itemsTotal = booking.items.reduce((s, i) => s + i.unitPrice * i.qty, 0);
    return { show, seats, priceOpts, ticketsTotal, itemsTotal, total: Math.round((ticketsTotal + itemsTotal) * 100) / 100 };
  }, [booking, member]);
}
