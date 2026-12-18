import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { CheckoutLayout, Toast } from '../components/Layout';
import {
  IconChevronRight, IconCheck, IconFullscreen, IconInfo, IconMinusCircle, IconPerson, IconPlusCircle, IconSpinner,
  IconTicket, IconWheelchair, IconZoomIn, IconZoomOut,
} from '../components/Icons';
import {
  WEEKDAYS_SHORT, formatDateShort, getAuditorium, getCinema, getFilm, getShowtime, parseIso, showtimes,
} from '../data/catalog';
import { lsiOrderState, syncSeats, useLsiOrder } from '../data/lsiOrder';

const lsiOrderSeats = () => lsiOrderState().order?.screeningItems.map((s) => s.seatId) ?? [];
import { buildSeatPlan, createsSingleGap, selectableSeatIds, type Seat } from '../data/seatplan';
import { LSI_TEST, LIVE, fetchTickets, hasOccupancy, hasTickets, liveTicket, refreshOccupancy } from '../data/live';
import { TICKET_LABEL, euro, ticketPrice, useStore, type TicketType } from '../state/store';
import { LOGE_SURCHARGE, findSeatUpgrade } from '../data/upsell';
import { ComfortSeatArt, MiniSeatMap, UpsellModal } from '../components/Upsell';

// Original seat-plan units: 16 x 16 seat box, 16 horizontal / 20 vertical pitch, rendered at ~2.55x.
const PITCH_X = 16;
const PITCH_Y = 20;
const SEAT = 16;
const SCALE = 2.55;

// Seat glyphs drawn in a 100x100 box (sofa shape like the original, own artwork).
const SOFA = 'M20 32 V29 C20 24 24 20 29 20 H71 C76 20 80 24 80 29 V32 C75 34 71.5 38 71.5 44 V58.5 H28.5 V44 C28.5 38 25 34 20 32 Z M84.4 35.4 C79.7 35.4 75.8 39.3 75.8 44 V62.9 H24.2 V44 C24.2 39.3 20.3 35.4 15.6 35.4 C10.9 35.4 7 39.3 7 44 V71.4 C7 76.1 10.9 80 15.6 80 H84.4 C89.1 80 93 76.1 93 71.4 V44 C93 39.3 89.1 35.4 84.4 35.4 Z';
const BLOCK = 'M84.4 35.4 H80.1 V28.6 C80.1 23.9 76.2 20 71.5 20 H28.5 C23.8 20 19.9 23.9 19.9 28.6 V35.4 H15.6 C10.9 35.4 7 39.3 7 44 V71.4 C7 76.1 10.9 80 15.6 80 H84.4 C89.1 80 93 76.1 93 71.4 V44 C93 39.3 89.1 35.4 84.4 35.4 Z';

function SeatGlyph({ seat, state, dim, onClick }: {
  seat: Seat;
  state: 'free' | 'taken' | 'selected';
  dim: boolean;
  onClick?: () => void;
}) {
  const x = seat.col * PITCH_X;
  const y = (seat.row - 1) * PITCH_Y;
  const areaColor = seat.area === 'loge' ? 'var(--loge)' : 'var(--parkett)';
  let body: JSX.Element;
  if (state === 'taken') {
    body = (
      <>
        <path d={BLOCK} fill="var(--grey)" />
        <g transform="translate(29 26) scale(1.9)" fill="#fff"><circle cx="11" cy="7" r="5" /><path d="M2 24v-3c0-4 6-6 9-6s9 2 9 6v3z" /></g>
      </>
    );
  } else if (state === 'selected') {
    body = (
      <>
        <path d={BLOCK} fill="var(--green)" />
        <path d="M33 50 L45 62 L68 37" stroke="#fff" strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </>
    );
  } else if (seat.wheelchair) {
    body = (
      <>
        <path d={BLOCK} fill="var(--loge)" />
        <g transform="translate(30 22) scale(2.2)" stroke="#111" strokeWidth="2" fill="none" strokeLinecap="round">
          <circle cx="10" cy="2.5" r="1.5" fill="#111" stroke="none" />
          <path d="M10 5v6h5l2 5" /><path d="M10 8h4" /><path d="M7 9a4.6 4.6 0 1 0 6.3 6" />
        </g>
      </>
    );
  } else {
    body = <path d={SOFA} fill={areaColor} />;
  }
  return (
    <g
      className={`seat ${onClick ? 'clickable' : ''} ${dim ? 'dim' : ''}`}
      transform={`translate(${x} ${y})`}
      onClick={onClick}
      data-name={`Reihe ${seat.row}, Platz ${seat.label ?? seat.number}`}
    >
      <title>{`Reihe ${seat.row}, Platz ${seat.label ?? seat.number}`}</title>
      <rect width={SEAT} height={SEAT} fill="#fff" fillOpacity={0} />
      <g transform={`scale(${SEAT / 100})`}>{body}</g>
    </g>
  );
}

export default function SeatSelection() {
  const { cinemaId = '', showId = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const store = useStore();
  const { session, booking, startBooking, setSeats, moveTicket, orders } = store;
  const show = getShowtime(showId);
  const [toast, setToast] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [busy, setBusy] = useState(false);
  const [dimAll, setDimAll] = useState(false);

  useEffect(() => {
    if (show) startBooking(show.id);
  }, [show, startBooking]);

  // Helios mode: live seat occupancy (read-only), refreshed every 30 s.
  const [occTick, setOccTick] = useState(0);
  const [occError, setOccError] = useState(false);
  useEffect(() => {
    if (!LIVE || !show) return;
    let live = true;
    const load = () => refreshOccupancy(show.cinemaId, show.id)
      .then(() => live && setOccTick((t) => t + 1))
      .catch(() => live && setOccError(true));
    load();
    const t = setInterval(load, 30000);
    return () => { live = false; clearInterval(t); };
  }, [show]);

  // Helios mode: live ticket prices for the first selected seat (read-only).
  const firstSeat = booking?.showId === show?.id ? booking?.seats[0] : undefined;
  useEffect(() => {
    if (!LIVE || !show || !firstSeat || hasTickets(show.id)) return;
    let live = true;
    fetchTickets(show.cinemaId, show.id, firstSeat).then(() => live && setOccTick((t) => t + 1)).catch(() => {});
    return () => { live = false; };
  }, [show, firstSeat]);

  // LSI Test mode: the selection is mirrored into a real basket on the test server (seat lock).
  const lsi = useLsiOrder();
  const selKey = booking?.showId === show?.id ? `${booking?.seats.join(',')}|${booking?.tickets.normal}` : '';
  useEffect(() => {
    if (!LSI_TEST || !show || booking?.showId !== show.id) return;
    const t = setTimeout(() => {
      syncSeats(show.cinemaId, show.id, booking.seats, booking.tickets.normal)
        .catch((e) => {
          setToast(`Testserver: ${(e as Error).message}`);
          // fall back to what the server really holds
          setSeats((lsiOrderSeats()));
          refreshOccupancy(show.cinemaId, show.id).then(() => setOccTick((n) => n + 1)).catch(() => {});
        });
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selKey]);

  const auditorium = show ? getAuditorium(show.auditoriumId) : null;
  // seats sold in this prototype show up as occupied (not in LSI Test mode: the server knows)
  const soldHere = useMemo(() => (LSI_TEST ? [] : orders.filter((o) => o.showId === showId).flatMap((o) => o.seats)), [orders, showId]);
  const plan = useMemo(
    () => (show && auditorium ? buildSeatPlan(show, auditorium, soldHere) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [show, auditorium, soldHere, occTick, lsi.order],
  );

  const [upgrade, setUpgrade] = useState<Seat[] | null>(null);
  const [loginError, setLoginError] = useState(() => new URLSearchParams(location.search).has('anmeldefehler'));

  if (!show || !plan || !auditorium) {
    return <div className="co-main"><p>Vorstellung nicht gefunden.</p></div>;
  }
  if (LIVE && !hasOccupancy(show.id)) {
    return <div className="co-main"><p style={{ padding: 40 }}>{occError ? 'Die Saalbelegung konnte nicht von Helios geladen werden.' : 'Saalbelegung wird live von Helios geladen …'}</p></div>;
  }
  const film = getFilm(show.filmId);
  const cinema = getCinema(cinemaId || show.cinemaId);
  const selected = booking?.showId === show.id ? booking.seats : [];
  const tickets = booking?.showId === show.id ? booking.tickets : { normal: 0, handicap: 0 };
  const selectable = selectableSeatIds(plan, selected);
  const selSeats = plan.seats.filter((s) => selected.includes(s.id));
  const loge = selSeats.some((s) => s.area === 'loge');
  const priceOpts = { loge, format: show.format, ultimate: show.label === 'ULTIMATE', member: session?.kind === 'user', showId: show.id };

  // date + time strips: same film in the same cinema
  const sameFilm = showtimes.filter((s) => s.filmId === show.filmId && s.cinemaId === show.cinemaId);
  const dates = Array.from(new Set(sameFilm.map((s) => s.date))).sort();
  const times = sameFilm.filter((s) => s.date === show.date).sort((a, b) => a.time.localeCompare(b.time));

  // Error state of the original when the login hand-over fails (e.g. a stale guest session).
  // Reproduced via ?anmeldefehler in the URL.

  const goToShow = (id: string) => {
    store.cancelBooking();
    navigate(`/checkout/${show.cinemaId}/${id}`);
  };

  const onSeat = (seat: Seat) => {
    if (seat.occupied) return;
    if (!session) {
      // The original redirects to the login page on the first seat click.
      navigate('/auth', { state: { returnTo: location.pathname } });
      return;
    }
    let next: string[];
    if (selected.includes(seat.id)) {
      next = selected.filter((id) => id !== seat.id);
    } else {
      if (selectable && !selectable.has(seat.id)) {
        setToast('Die Platzauswahl darf nur aus nebeneinanderliegenden Plätzen bestehen');
        return;
      }
      next = [...selected, seat.id];
      // Like the original: refused on click, but only when the single gap is avoidable.
      if (createsSingleGap(plan, next)) {
        setToast('Es dürfen keine Einzelplatz-Lücken entstehen');
        return;
      }
    }
    // short "reserving" state like the original
    setDimAll(true);
    setBusy(true);
    setSeats(next);
    setTimeout(() => { setBusy(false); setDimAll(false); }, 700);
  };

  const width = plan.cols * PITCH_X;
  const height = plan.rows * PITCH_Y;
  const total = selSeats.length;

  return (
    <CheckoutLayout cinemaName={cinema.name}>
      {toast && <Toast text={toast} onClose={() => setToast(null)} />}
      {upgrade && (() => {
        const seatsText = (list: Seat[]) => {
          const nums = list.map((x) => x.number).sort((a, b) => a - b);
          return `Reihe ${list[0].row}, ${nums.length > 1 ? `Plätze ${nums[0]}–${nums[nums.length - 1]}` : `Platz ${nums[0]}`}`;
        };
        const goOn = () => navigate(`/checkout/${show.cinemaId}/${show.id}/products`);
        return (
          <UpsellModal
            art={<ComfortSeatArt />}
            badge="UPGRADE"
            title="Gönn dir die Loge!"
            accept="Ja, in die Loge wechseln"
            decline="Nein danke, meine Plätze behalten"
            onAccept={() => { setSeats(upgrade.map((x) => x.id)); setUpgrade(null); goOn(); }}
            onDecline={() => { setUpgrade(null); goOn(); }}
          >
            <p className="upsell-text">
              Breite, gepolsterte Sessel, mehr Beinfreiheit und der perfekte Blick auf die Leinwand: In der Loge lehnst du dich
              entspannt zurück und genießt den Film wie im eigenen Heimkino.{upgrade.length > 1 ? ' Für euch sind dort noch Plätze direkt nebeneinander frei.' : ' Dort ist noch ein Top-Platz für dich frei.'}
            </p>
            <div className="upsell-compare">
              <div><span className="dot cur" /> Deine Auswahl<b>{seatsText(selSeats)} · Parkett</b></div>
              <div><span className="dot prop" /> Unser Vorschlag<b>{seatsText(upgrade)} · Loge</b></div>
            </div>
            <MiniSeatMap plan={plan} current={selected} proposal={upgrade} />
            <div className="upsell-price">
              nur <b>+{euro(LOGE_SURCHARGE)}</b> pro Platz
              {upgrade.length > 1 && <> · gesamt +{euro(LOGE_SURCHARGE * upgrade.length)}</>}
            </div>
          </UpsellModal>
        );
      })()}
      {loginError && (
        <div className="login-error">
          <div className="box">
            <p>Die Anmeldung ist fehlgeschlagen.</p>
            <div className="btns">
              <button className="grey" onClick={() => { store.cancelBooking(); navigate('/aachen/programm'); }}>Buchung verlassen</button>
              <button onClick={() => { setSeats([]); setLoginError(false); navigate(location.pathname, { replace: true }); }}>Plätze neu wählen</button>
            </div>
          </div>
        </div>
      )}
      <div className="co-grid">
        <div>
          <div className="film-head">
            <h1>{film.title}</h1>
            <div className="tags">
              <span>{auditorium.name}</span>
              <span>{film.durationMin} Min</span>
              <span>FSK {film.fsk}</span>
              <span>{show.format}</span>
              <span>{formatDateShort(show.date)}</span>
              <IconInfo size={18} />
            </div>
          </div>

          <div className="date-strip">
            {dates.map((d) => {
              const dt = parseIso(d);
              const first = sameFilm.filter((s) => s.date === d).sort((a, b) => a.time.localeCompare(b.time))[0];
              return (
                <button key={d} className={d === show.date ? 'on' : ''} onClick={() => d !== show.date && goToShow(first.id)}>
                  <small>{WEEKDAYS_SHORT[dt.getDay()]}</small>
                  <b>{dt.getDate()}</b>
                </button>
              );
            })}
          </div>
          <div className="time-strip">
            {times.map((t) => (
              <button key={t.id} className={t.id === show.id ? 'on' : ''} onClick={() => t.id !== show.id && goToShow(t.id)}>
                {t.time}<sup>{t.format}</sup>
              </button>
            ))}
          </div>

          <div className="hall">
            <div className="hall-tools">
              <button onClick={() => setZoom((z) => Math.min(1.8, z + 0.2))} aria-label="Vergrößern"><IconZoomIn /></button>
              <button onClick={() => setZoom((z) => Math.max(0.6, z - 0.2))} aria-label="Verkleinern"><IconZoomOut /></button>
              <button onClick={() => setZoom(1)} aria-label="Zurücksetzen"><IconFullscreen /></button>
            </div>
            <div className="hall-viewport">
              <div className="screen" style={{ width: Math.max(width * SCALE * zoom, 300) }}>
                <svg viewBox="0 0 560 30" width="100%" height="30" preserveAspectRatio="none">
                  <path d="M2 28 Q280 -8 558 28" stroke="#fff" strokeWidth="2" fill="none" />
                </svg>
                Leinwand
              </div>
              <svg className="seat-svg" width={width * SCALE * zoom} height={height * SCALE * zoom} viewBox={`0 0 ${width} ${height}`}>
                {plan.seats.map((s) => {
                  const isSel = selected.includes(s.id);
                  const state = isSel ? 'selected' : s.occupied ? 'taken' : 'free';
                  const dim = dimAll ? !isSel : !!selectable && !isSel && !selectable.has(s.id);
                  return (
                    <SeatGlyph
                      key={s.id}
                      seat={s}
                      state={state}
                      dim={dim}
                      onClick={!s.occupied ? () => onSeat(s) : undefined}
                    />
                  );
                })}
              </svg>
            </div>
            <div className="legend">
              <div className="areas">
                <div className="area" style={{ color: 'var(--loge)' }}><i style={{ background: 'var(--loge)' }} /><span><em style={{ color: '#fff', fontStyle: 'normal' }}>Loge</em></span></div>
                <div className="area" style={{ color: 'var(--parkett)' }}><i style={{ background: 'var(--parkett)' }} /><span><em style={{ color: '#fff', fontStyle: 'normal' }}>Parkett</em></span></div>
              </div>
              <div className="states">
                <span><IconCheck size={11} /> ausgewählt</span>
                <span><IconPerson size={11} /> besetzt</span>
                <span><IconWheelchair size={11} /> Rollstuhlplatz</span>
              </div>
            </div>
          </div>
        </div>

        <aside className="panel">
          <h2><IconTicket /> Deine Tickets</h2>
          {total === 0 ? (
            <div className="hint">Wähle einen Sitzplatz aus</div>
          ) : (
            (['normal', 'handicap'] as TicketType[])
              // Helios mode: hide the second row when the screening has only one ticket type
              .filter((t) => !(LIVE && t === 'handicap' && liveTicket(show.id, 'normal')?.id === liveTicket(show.id, 'handicap')?.id && tickets.handicap === 0))
              .map((t) => {
              const other: TicketType = t === 'normal' ? 'handicap' : 'normal';
              return (
                <div className="tt-row" key={t}>
                  <span><b>{(LIVE && liveTicket(show.id, t)?.name) || TICKET_LABEL[t]}</b><span className="p">{euro(ticketPrice(t, priceOpts))}</span></span>
                  <span className="stepper">
                    <button disabled={busy || t === 'normal' || tickets[t] === 0} onClick={() => moveTicket(other, t)} aria-label="weniger"><IconMinusCircle /></button>
                    <span className={`n ${tickets[t] > 0 ? 'big' : ''}`}>{tickets[t]}</span>
                    <button disabled={busy || t === 'normal' || tickets[other] === 0} onClick={() => moveTicket(t, other)} aria-label="mehr"><IconPlusCircle /></button>
                  </span>
                </div>
              );
            })
          )}
          <div className="spacer" />
          <button
            className="btn-primary"
            disabled={(total === 0 && !busy) || (LSI_TEST && lsi.busy)}
            onClick={() => {
              if (createsSingleGap(plan, selected)) {
                setToast('Es dürfen keine Einzelplatz-Lücken entstehen');
                return;
              }
              const offer = findSeatUpgrade(plan, selected);
              if (offer) setUpgrade(offer);
              else navigate(`/checkout/${show.cinemaId}/${show.id}/products`);
            }}
          >
            Weiter {busy ? <IconSpinner size={14} /> : <IconChevronRight size={14} />}
          </button>
        </aside>
      </div>
    </CheckoutLayout>
  );
}
