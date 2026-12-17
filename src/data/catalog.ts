import { BRAND } from '../brand';
// Mock catalogue: cities, cinemas, films, showtimes.
// Data mirrors what the real programme page showed on 2026-12-17 (Aachen region),
// but everything here is static demo data.

export interface City {
  slug: string;
  name: string;
}

export interface Cinema {
  id: string;
  city: string;
  name: string;
  shortName: string;
}

export interface Film {
  id: string;
  title: string;
  durationMin: number;
  fsk: 0 | 6 | 12 | 16 | 18;
  genre: string;
  week: number;
  badge?: 'NEU' | 'VVK';
  /** Programme properties used by the filter (Kinderfilm, Familienkino, ...). */
  tags?: string[];
  /** Optional poster image in public/, e.g. 'posters/avengers-doomsday.jpg'. */
  posterUrl?: string;
  /** Two colours used for the generated poster placeholder. */
  poster: [string, string];
}

export interface Auditorium {
  id: string;
  cinemaId: string;
  name: string;
  layout: 'tower' | 'eden' | 'small' | 'helios';
}

export interface Showtime {
  id: string;
  filmId: string;
  cinemaId: string;
  auditoriumId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  format: '2D' | '3D';
  features: string[]; // e.g. D-BOX, Dolby Atmos
  barrierFree: boolean;
  label?: 'ULTIMATE' | 'PREMIUM';
  /** Original version, e.g. "englisch". */
  ov?: string;
}

export const cities: City[] = [
  { slug: 'aachen', name: 'Aachen' },
  { slug: 'aichach', name: 'Aichach' },
  { slug: 'alsdorf', name: 'Alsdorf' },
  { slug: 'amberg', name: 'Amberg' },
  { slug: 'arnsberg', name: 'Arnsberg' },
  { slug: 'bad-hersfeld', name: 'Bad Hersfeld' },
  { slug: 'bad-kreuznach', name: 'Bad Kreuznach' },
  { slug: 'baden-baden', name: 'Baden-Baden' },
  { slug: 'baunatal', name: 'Baunatal' },
  { slug: 'bayreuth', name: 'Bayreuth' },
  { slug: 'bergisch-gladbach', name: 'Bergisch Gladbach' },
  { slug: 'berlin-alhambra', name: 'Berlin Alhambra' },
];

export const cinemas: Cinema[] = [
  { id: '329', city: 'aachen', name: `${BRAND} Alsdorf`, shortName: `${BRAND} Alsdorf` },
  { id: '330', city: 'aachen', name: 'Capitol Aachen', shortName: 'Capitol Aachen' },
  { id: '331', city: 'aachen', name: 'Eden Palast Aachen', shortName: 'Eden Palast' },
];

export const auditoriums: Auditorium[] = [
  { id: 'tower5', cinemaId: '329', name: 'Tower 5', layout: 'tower' },
  { id: 'tower6', cinemaId: '329', name: 'Tower 6', layout: 'tower' },
  { id: 'tower7', cinemaId: '329', name: 'ULTIMATE. Tower 7', layout: 'tower' },
  { id: 'gloria', cinemaId: '329', name: 'Gloria', layout: 'small' },
  { id: 'cap1', cinemaId: '330', name: 'Saal 1', layout: 'small' },
  { id: 'eden1', cinemaId: '331', name: 'Eden 1', layout: 'eden' },
  { id: 'eden4', cinemaId: '331', name: 'Eden 4', layout: 'small' },
];

export const films: Film[] = [
  { id: 'avengers-doomsday', posterUrl: 'posters/avengers-doomsday.svg', title: 'Avengers: Doomsday', durationMin: 150, fsk: 12, genre: 'Action / Abenteuer', week: 1, badge: 'NEU', poster: ['#1d2a22', '#7c8a86'] },
  { id: 'dune-part-three', posterUrl: 'posters/dune-part-three.svg', title: 'Dune: Part Three', durationMin: 166, fsk: 12, genre: 'Science-Fiction', week: 1, badge: 'NEU', tags: ['DUNESDAY'], poster: ['#3b2412', '#c98a4b'] },
  { id: 'jumanji-open-world', posterUrl: 'posters/jumanji-open-world.svg', title: 'Jumanji: Open World', durationMin: 118, fsk: 12, genre: 'Abenteuer / Komödie', week: 2, poster: ['#0f3a1d', '#6fbf4a'] },
  { id: 'angry-birds-3', posterUrl: 'posters/angry-birds-3.svg', title: 'Angry Birds 3 - Der Film', durationMin: 95, fsk: 0, genre: 'Animation', week: 1, badge: 'VVK', tags: ['Kinderfilm', 'Familienkino'], poster: ['#7a0d0d', '#f2c230'] },
  { id: 'ebenezer', posterUrl: 'posters/ebenezer.svg', title: 'Ebenezer - Eine Weihnachtsgeschichte', durationMin: 104, fsk: 6, genre: 'Drama / Fantasy', week: 3, tags: ['Familienkino', 'Filmdeal'], poster: ['#14233b', '#9fb6d9'] },
];

// ----- showtime generation --------------------------------------------------

export function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function today(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export const DAYS_AHEAD = 14;

interface Template {
  filmId: string;
  cinemaId: string;
  auditoriumId: string;
  time: string;
  format: '2D' | '3D';
  features?: string[];
  barrierFree?: boolean;
  label?: 'ULTIMATE' | 'PREMIUM';
  ov?: string;
}

// Daily pattern (taken from the real programme for Avengers on 17.12.).
const templates: Template[] = [
  { filmId: 'avengers-doomsday', cinemaId: '331', auditoriumId: 'eden1', time: '13:15', format: '2D' },
  { filmId: 'avengers-doomsday', cinemaId: '329', auditoriumId: 'tower5', time: '14:00', format: '3D', features: ['D-BOX'], barrierFree: true },
  { filmId: 'avengers-doomsday', cinemaId: '329', auditoriumId: 'tower6', time: '15:15', format: '2D', barrierFree: true },
  { filmId: 'avengers-doomsday', cinemaId: '331', auditoriumId: 'eden4', time: '15:45', format: '2D' },
  { filmId: 'avengers-doomsday', cinemaId: '329', auditoriumId: 'tower7', time: '16:00', format: '3D', features: ['Cinity', 'Dolby Atmos', 'D-BOX'], barrierFree: true, label: 'ULTIMATE' },
  { filmId: 'avengers-doomsday', cinemaId: '331', auditoriumId: 'eden1', time: '16:30', format: '2D' },
  { filmId: 'avengers-doomsday', cinemaId: '329', auditoriumId: 'gloria', time: '17:00', format: '2D', label: 'PREMIUM' },
  { filmId: 'avengers-doomsday', cinemaId: '329', auditoriumId: 'tower5', time: '17:45', format: '3D', features: ['D-BOX'], barrierFree: true },
  { filmId: 'avengers-doomsday', cinemaId: '329', auditoriumId: 'tower6', time: '19:30', format: '2D', barrierFree: true },
  { filmId: 'avengers-doomsday', cinemaId: '329', auditoriumId: 'tower5', time: '20:15', format: '3D', features: ['D-BOX'], barrierFree: true },
  { filmId: 'avengers-doomsday', cinemaId: '331', auditoriumId: 'eden1', time: '20:45', format: '2D' },
  { filmId: 'avengers-doomsday', cinemaId: '329', auditoriumId: 'tower7', time: '21:30', format: '3D', features: ['Dolby Atmos'], barrierFree: true, label: 'ULTIMATE' },
  { filmId: 'avengers-doomsday', cinemaId: '331', auditoriumId: 'eden1', time: '23:00', format: '2D', ov: 'englisch' },

  { filmId: 'dune-part-three', cinemaId: '329', auditoriumId: 'tower7', time: '13:30', format: '2D', features: ['Dolby Atmos'], barrierFree: true, label: 'ULTIMATE' },
  { filmId: 'dune-part-three', cinemaId: '330', auditoriumId: 'cap1', time: '17:15', format: '2D' },
  { filmId: 'dune-part-three', cinemaId: '329', auditoriumId: 'tower6', time: '20:00', format: '2D', barrierFree: true },
  { filmId: 'dune-part-three', cinemaId: '331', auditoriumId: 'eden1', time: '22:00', format: '2D' },
  { filmId: 'dune-part-three', cinemaId: '331', auditoriumId: 'eden4', time: '18:45', format: '2D', ov: 'englisch' },

  { filmId: 'jumanji-open-world', cinemaId: '329', auditoriumId: 'tower5', time: '14:30', format: '2D', barrierFree: true },
  { filmId: 'jumanji-open-world', cinemaId: '330', auditoriumId: 'cap1', time: '15:00', format: '2D' },
  { filmId: 'jumanji-open-world', cinemaId: '329', auditoriumId: 'tower6', time: '17:30', format: '3D', barrierFree: true },
  { filmId: 'jumanji-open-world', cinemaId: '331', auditoriumId: 'eden4', time: '20:30', format: '2D' },

  { filmId: 'angry-birds-3', cinemaId: '329', auditoriumId: 'gloria', time: '12:00', format: '2D', label: 'PREMIUM' },
  { filmId: 'angry-birds-3', cinemaId: '331', auditoriumId: 'eden4', time: '12:00', format: '2D' },
  { filmId: 'angry-birds-3', cinemaId: '330', auditoriumId: 'cap1', time: '14:15', format: '2D' },

  { filmId: 'ebenezer', cinemaId: '330', auditoriumId: 'cap1', time: '19:45', format: '2D' },
  { filmId: 'ebenezer', cinemaId: '329', auditoriumId: 'gloria', time: '20:00', format: '2D', label: 'PREMIUM' },
];

function buildShowtimes(): Showtime[] {
  const out: Showtime[] = [];
  const start = today();
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const date = isoDate(d);
    templates.forEach((t, idx) => {
      // VVK film starts in a few days
      if (t.filmId === 'angry-birds-3' && i < 3) return;
      out.push({
        id: `${date.replace(/-/g, '')}${String(idx).padStart(2, '0')}${t.cinemaId}`,
        filmId: t.filmId,
        cinemaId: t.cinemaId,
        auditoriumId: t.auditoriumId,
        date,
        time: t.time,
        format: t.format,
        features: t.features ?? [],
        barrierFree: !!t.barrierFree,
        label: t.label,
        ov: t.ov,
      });
    });
  }
  return out;
}

export const showtimes: Showtime[] = buildShowtimes();

export const getFilm = (id: string) => films.find((f) => f.id === id)!;
export const getCinema = (id: string) => cinemas.find((c) => c.id === id)!;
export const getAuditorium = (id: string) => auditoriums.find((a) => a.id === id)!;
export const getShowtime = (id: string) => showtimes.find((s) => s.id === id);

export const WEEKDAYS_SHORT = ['SO', 'MO', 'DI', 'MI', 'DO', 'FR', 'SA'];
export const WEEKDAYS_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
export const MONTHS_LONG = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

export function parseIso(date: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatDateShort(date: string): string {
  const d = parseIso(date);
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
}

export function formatDateLong(date: string): string {
  const d = parseIso(date);
  return `${WEEKDAYS_LONG[d.getDay()]}, ${d.getDate()}. ${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
}

export function dayLabel(date: string): string {
  const diff = Math.round((parseIso(date).getTime() - today().getTime()) / 86400000);
  if (diff === 0) return 'HEUTE';
  if (diff === 1) return 'MORGEN';
  const d = parseIso(date);
  return `${WEEKDAYS_SHORT[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.`;
}
