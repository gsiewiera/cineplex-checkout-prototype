// Trial data source: live, read-only data from the Helios REST API (restapi.helios.pl).
//
// Only public GET endpoints are used: cinemas, movies, screenings, auditorium layouts and the
// seat occupancy of a screening. Nothing is ever written to Helios: seat reservation, prices,
// snacks, vouchers and payment stay simulated in the prototype.
//
// The mode is switched on the yellow prototype bar (or with ?daten=helios / ?daten=demo) and
// is kept in localStorage. In demo mode this file is not used at all.
import { auditoriums, cinemas, cities, films, isoDate, showtimes, today, type Film, type Showtime } from './catalog';
import type { Seat, SeatPlan } from './seatplan';

const API = 'https://restapi.helios.pl/api';
const MODE_KEY = 'kino-datasource';
/** City shown in Helios mode (it has several Helios cinemas). */
export const HELIOS_CITY = 'Białystok';
const DAYS = 7;

export type DataSource = 'demo' | 'helios';

export function readDataSource(): DataSource {
  const p = new URLSearchParams(window.location.search).get('daten');
  if (p === 'helios' || p === 'demo') localStorage.setItem(MODE_KEY, p);
  return localStorage.getItem(MODE_KEY) === 'helios' ? 'helios' : 'demo';
}

export const DATA_SOURCE: DataSource = readDataSource();
export const HELIOS = DATA_SOURCE === 'helios';

export function setDataSource(mode: DataSource) {
  localStorage.setItem(MODE_KEY, mode);
}

// ----- API types (only the fields the prototype uses) -----------------------------------

interface HCinema { id: string; name: string; city: string }
interface HMovie {
  id: string;
  title: string;
  duration: number | null;
  genres: { name: string }[];
  posters: string[];
  ratings: { symbol: string }[];
  isForChildren: boolean;
  premiereDate: string | null;
}
interface HScreening {
  id: string;
  cinemaId: string;
  screenId: string;
  movieId: string;
  screeningTimeFrom: string; // 2026-12-17T13:30:00+01:00
  printType: string | null;
  speakingType: string | null;
  release: string | null;
  saleTimeTo: string | null;
}
export interface HScreen {
  id: string;
  name: string;
  rows: { id: string; legend: string; coordinate: number }[];
  cols: { id: string; coordinate: number }[];
  seats: { id: string; symbol: string; kind: string; rowId: string; colId: string; wheelchairSeat: boolean }[];
  groups: { name: string; type: string; seatIds: string[] }[];
}
interface HOccupancy { occupiedSeats: string[]; lockGroups: { lockedSeats: string[] }[] }

async function get<T>(path: string): Promise<T> {
  const r = await fetch(`${API}${path}`, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`Helios ${r.status} ${path}`);
  return (await r.json()) as T;
}

interface HTicket { id: string; name: string; price: number; priceWithMandatoryExtraFees: number; seatId: string }

const screens = new Map<string, HScreen>();
const tickets = new Map<string, HTicket[]>();
const occupancy = new Map<string, Set<string>>();

const FSK = [0, 6, 12, 16, 18] as const;
function toFsk(symbol: string | undefined): Film['fsk'] {
  const n = Number(symbol ?? 0) || 0;
  // Polish ratings (b.o., 7, 12, 13, 15, 16, 18) mapped to the nearest badge the UI knows.
  return [...FSK].reverse().find((f) => n >= f) ?? 0;
}

const PALETTE: [string, string][] = [['#1d2a22', '#7c8a86'], ['#3b2412', '#c98a4b'], ['#0f3a1d', '#6fbf4a'], ['#14233b', '#9fb6d9'], ['#7a0d0d', '#f2c230']];

function toFilm(m: HMovie, i: number): Film {
  const premiere = m.premiereDate ? new Date(m.premiereDate) : null;
  const weeks = premiere ? Math.max(1, Math.ceil((Date.now() - premiere.getTime()) / (7 * 864e5))) : 1;
  return {
    id: m.id,
    title: m.title,
    durationMin: m.duration ?? 0,
    fsk: toFsk(m.ratings?.[0]?.symbol),
    genre: (m.genres ?? []).map((g) => g.name).join(' / ') || 'Film',
    week: weeks,
    badge: premiere && premiere.getTime() > Date.now() ? 'VVK' : weeks === 1 ? 'NEU' : undefined,
    tags: m.isForChildren ? ['Kinderfilm', 'Familienkino'] : [],
    posterUrl: m.posters?.[0],
    poster: PALETTE[i % PALETTE.length],
  };
}

function toShowtime(s: HScreening): Showtime {
  const speaking = s.speakingType === 'DUB' ? 'Dubbing' : s.speakingType === 'NAP' ? 'Napisy' : s.speakingType || '';
  const extra = (s.release ?? '').split('/').map((x) => x.trim()).filter((x) => x && !/^(2D|3D|DUB|NAP)$/i.test(x));
  return {
    id: s.id,
    filmId: s.movieId,
    cinemaId: s.cinemaId,
    auditoriumId: s.screenId,
    date: s.screeningTimeFrom.slice(0, 10),
    time: s.screeningTimeFrom.slice(11, 16),
    format: (s.printType ?? '').includes('3D') ? '3D' : '2D',
    features: [speaking, ...extra].filter(Boolean),
    barrierFree: false,
  };
}

/** Loads the Helios programme of HELIOS_CITY and replaces the demo catalogue in place. */
export async function loadHelios(): Promise<void> {
  const allCinemas = await get<HCinema[]>('/cinema');
  const cins = allCinemas.filter((c) => c.city === HELIOS_CITY);
  if (cins.length === 0) throw new Error('Keine Kinos gefunden');
  const start = today();
  const end = new Date(start);
  end.setDate(start.getDate() + DAYS - 1);
  const range = `dateTimeFrom=${isoDate(start)}T00:00:00&dateTimeTo=${isoDate(end)}T23:59:59`;

  const [movies, perCinema] = await Promise.all([
    get<HMovie[]>('/movie'),
    Promise.all(
      cins.map(async (c) => ({
        cinema: c,
        screens: await get<HScreen[]>(`/cinema/${c.id}/screen`),
        screenings: await get<HScreening[]>(`/cinema/${c.id}/screening?${range}`),
      })),
    ),
  ]);

  const now = Date.now();
  const screenings = perCinema.flatMap((x) => x.screenings).filter((s) => new Date(s.screeningTimeFrom).getTime() > now);
  const movieById = new Map(movies.map((m) => [m.id, m]));
  // screenings can reference movies missing from the general list (events, previews)
  const missing = [...new Set(screenings.map((s) => s.movieId))].filter((id) => !movieById.has(id));
  const extra = await Promise.all(missing.map((id) => get<HMovie>(`/movie/${id}`).catch(() => null)));
  extra.forEach((m) => m && movieById.set(m.id, m));

  const usedMovies = [...new Set(screenings.map((s) => s.movieId))]
    .map((id) => movieById.get(id))
    .filter((m): m is HMovie => !!m);

  perCinema.forEach((x) => x.screens.forEach((s) => screens.set(s.id, s)));

  cities.splice(0, cities.length, { slug: 'aachen', name: HELIOS_CITY });
  cinemas.splice(0, cinemas.length, ...cins.map((c) => ({ id: c.id, city: 'aachen', name: `Helios ${c.name}`, shortName: c.name })));
  auditoriums.splice(
    0,
    auditoriums.length,
    ...perCinema.flatMap((x) => x.screens.map((s) => ({ id: s.id, cinemaId: x.cinema.id, name: s.name, layout: 'helios' as const }))),
  );
  films.splice(0, films.length, ...usedMovies.map(toFilm));
  showtimes.splice(
    0,
    showtimes.length,
    ...screenings
      .filter((s) => movieById.has(s.movieId) && screens.has(s.screenId))
      .map(toShowtime)
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
  );
}

/** Fetches the live occupancy of a screening (read-only). */
export async function refreshOccupancy(cinemaId: string, screeningId: string): Promise<void> {
  const o = await get<HOccupancy>(`/cinema/${cinemaId}/screening/${screeningId}/occupancy`);
  occupancy.set(screeningId, new Set([...o.occupiedSeats, ...o.lockGroups.flatMap((g) => g.lockedSeats)]));
}

export function hasOccupancy(screeningId: string) {
  return occupancy.has(screeningId);
}

/** Seat plan of a Helios auditorium with the live occupancy of the screening. */
export function buildHeliosPlan(show: Showtime, extraOccupied: string[]): SeatPlan {
  const screen = screens.get(show.auditoriumId);
  if (!screen) return { rows: 0, cols: 0, seats: [] };
  const occ = occupancy.get(show.id) ?? new Set<string>();
  const rowIndex = new Map([...screen.rows].sort((a, b) => a.coordinate - b.coordinate).map((r, i) => [r.id, i + 1]));
  const colCoord = new Map(screen.cols.map((c) => [c.id, c.coordinate]));
  const couch = new Set(screen.groups.filter((g) => g.type === 'couch').flatMap((g) => g.seatIds));
  const seats: Seat[] = screen.seats
    .filter((s) => s.kind === '0') // kind 1 = empty space / aisle
    .map((s) => ({
      id: s.id,
      // grid row; the legends of Helios rows are 1..n from the screen as well
      row: rowIndex.get(s.rowId) ?? 1,
      number: parseInt(s.symbol.replace(/\D/g, ''), 10) || 0,
      label: /^\d+$/.test(s.symbol) ? undefined : s.symbol,
      col: colCoord.get(s.colId) ?? 0,
      area: couch.has(s.id) ? 'loge' : 'parkett',
      wheelchair: s.wheelchairSeat,
      occupied: occ.has(s.id) || extraOccupied.includes(s.id),
    }));
  return {
    rows: screen.rows.length,
    cols: Math.max(0, ...screen.cols.map((c) => c.coordinate)) + 1,
    seats,
  };
}

/**
 * Live ticket prices (read-only). Helios only returns prices for concrete seats, so the
 * prototype asks for the first selected seat. Prices include the mandatory extra fees
 * (e.g. Dream surcharge, online fee).
 */
export async function fetchTickets(cinemaId: string, screeningId: string, seatId: string): Promise<void> {
  const list = await get<HTicket[]>(`/cinema/${cinemaId}/screening/${screeningId}/tickets?seatIds=${seatId}`);
  if (list.length) tickets.set(screeningId, list);
}

export function hasTickets(screeningId: string) {
  return tickets.has(screeningId);
}

/** 'normal' = first (standard) ticket, 'handicap' = cheapest reduced ticket, if any. */
export function heliosTicket(screeningId: string, type: 'normal' | 'handicap'): HTicket | null {
  const list = tickets.get(screeningId);
  if (!list?.length) return null;
  if (type === 'normal') return list[0];
  const others = list.slice(1).sort((a, b) => a.priceWithMandatoryExtraFees - b.priceWithMandatoryExtraFees);
  return others[0] ?? list[0];
}
