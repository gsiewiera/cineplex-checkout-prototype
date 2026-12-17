import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { SiteHeader } from '../components/Layout';
import { useStore } from '../state/store';
import { Poster } from '../components/Art';
import {
  MONTHS_LONG, cinemas, cities, dayLabel, films, getAuditorium, getCinema, isoDate, parseIso, showtimes, today,
  type Film, type Showtime,
} from '../data/catalog';
import {
  IconCalendar, IconChevronDown, IconChevronLeft, IconChevronRight, IconClapper, IconClose, IconHeart, IconInfo,
  IconLines, IconPin, IconSliders, IconStar, IconTicket, IconWheelchair,
} from '../components/Icons';

/* ------------------------------------------------------------------ */
/* Filter model ("Programm filtern" drawer of the original)            */
/* ------------------------------------------------------------------ */

type Pred = (s: Showtime, f: Film) => boolean;
interface FilterDef { key: string; label: string; test: Pred }
interface FilterGroup { title: string; items: FilterDef[] }

const tag = (t: string): Pred => (_s, f) => !!f.tags?.includes(t);

const FILTER_GROUPS: FilterGroup[] = [
  {
    title: 'Version',
    items: [
      { key: '2d', label: '2D', test: (s) => s.format === '2D' },
      { key: '3d', label: '3D', test: (s) => s.format === '3D' },
      { key: 'atmos', label: 'Dolby Atmos', test: (s) => s.features.includes('Dolby Atmos') },
      { key: 'dbox', label: 'D-BOX', test: (s) => s.features.includes('D-BOX') },
      { key: 'cinity', label: 'Cinity', test: (s) => s.features.includes('Cinity') },
      { key: 'ov', label: 'Originalversion', test: (s) => !!s.ov },
    ],
  },
  {
    title: 'Saal-Arten',
    items: [
      { key: 'ultimate', label: 'ULTIMATE.', test: (s) => s.label === 'ULTIMATE' },
      { key: 'premium', label: 'Premium-Saal', test: (s) => s.label === 'PREMIUM' },
    ],
  },
  {
    title: 'Eigenschaften',
    items: [
      { key: 'neu', label: 'Neu', test: (_s, f) => f.badge === 'NEU' },
      { key: 'vvk', label: 'Vorverkauf', test: (_s, f) => f.badge === 'VVK' },
      { key: 'dunesday', label: 'DUNESDAY', test: tag('DUNESDAY') },
      { key: 'kinderfilm', label: 'Kinderfilm', test: tag('Kinderfilm') },
      { key: 'familienkino', label: 'Familienkino', test: tag('Familienkino') },
      { key: 'filmdeal', label: 'Filmdeal', test: tag('Filmdeal') },
      { key: 'cinecafe', label: 'Cinecafé', test: tag('Cinecafé') },
      { key: 'knaeuel', label: 'Kino & Knäuel', test: tag('Kino & Knäuel') },
      { key: 'klassik', label: 'Klassik', test: tag('Klassik') },
      { key: 'vino', label: 'Kino&Vino', test: tag('Kino&Vino') },
      { key: 'spotlight', label: 'Spotlight on', test: tag('Spotlight on') },
      { key: 'tncc', label: 'Thursday Night Cinema Club', test: tag('Thursday Night Cinema Club') },
    ],
  },
  {
    title: 'Altersfreigabe',
    items: ([0, 6, 12, 16, 18] as const).map((n) => ({ key: `fsk${n}`, label: `FSK ${n}`, test: ((_s: Showtime, f: Film) => f.fsk === n) as Pred })),
  },
];
const FILTERS = new Map(FILTER_GROUPS.flatMap((g) => g.items).map((i) => [i.key, i]));

const matches = (s: Showtime, keys: string[]) => {
  const f = films.find((x) => x.id === s.filmId)!;
  return keys.every((k) => FILTERS.get(k)?.test(s, f) ?? true);
};

/* Kategorien view: the sections of the original */
const CATEGORY_SECTIONS: { title: string; test: (s: Showtime) => boolean }[] = [
  { title: 'Alle Filme', test: () => true },
  { title: 'ULTIMATE.', test: (s) => s.label === 'ULTIMATE' },
  { title: 'D-BOX', test: (s) => s.features.includes('D-BOX') },
  { title: 'Premium-Saal', test: (s) => s.label === 'PREMIUM' },
  { title: 'Originalversion', test: (s) => !!s.ov },
];

export default function Programm() {
  const { city = 'aachen' } = useParams();
  const navigate = useNavigate();
  const { session } = useStore();
  // Login is offered as soon as a showtime is picked (customer prices, vouchers, points).
  const openShow = (id: string, cin: string) => {
    const target = `/checkout/${cin}/${id}`;
    if (session?.kind === 'user') navigate(target);
    else navigate('/auth', { state: { returnTo: target, reason: 'show' } });
  };
  const [params, setParams] = useSearchParams();
  const [cinemaFilter, setCinemaFilter] = useState<string | 'all'>('all');
  const [drawer, setDrawer] = useState<null | 'city' | 'calendar' | 'filter'>(null);
  const [cityOpen, setCityOpen] = useState(false);
  const cityObj = cities.find((c) => c.slug === city) ?? cities[0];
  const cityCinemas = cinemas.filter((c) => c.city === cityObj.slug);

  // state in the URL, like the original (?view=kategorien, ?performancesFilters=YYYY-MM-DD, ?releaseFilters=...)
  const view = params.get('view') === 'kategorien' ? 'kategorien' : 'spielzeit';
  const date = params.get('performancesFilters');
  const dateMode = params.get('dateMode') === 'kalender' ? 'kalender' : 'heute';
  const filters = useMemo(() => (params.get('releaseFilters') ?? '').split(',').filter((k) => FILTERS.has(k)), [params]);
  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v === null || v === '' ? next.delete(k) : next.set(k, v)));
    setParams(next, { replace: false });
  };

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const todayIso = isoDate(today());

  /** All upcoming shows of the city (before cinema / date / property filters). */
  const cityShows = useMemo(
    () =>
      showtimes
        .filter((s) => cityCinemas.some((c) => c.id === s.cinemaId))
        .filter((s) => {
          if (s.date !== todayIso) return true;
          const [h, m] = s.time.split(':').map(Number);
          return h * 60 + m > nowMinutes - 15;
        }),
    [cityCinemas, nowMinutes, todayIso],
  );

  const applyBase = (list: Showtime[], keys: string[], cinema: string | 'all' = cinemaFilter) =>
    list
      .filter((s) => cinema === 'all' || s.cinemaId === cinema)
      .filter((s) => !date || s.date === date)
      .filter((s) => matches(s, keys));

  const visibleShows = applyBase(cityShows, filters);

  const byFilm = films
    .map((f) => ({
      film: f,
      list: visibleShows.filter((s) => s.filmId === f.id).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    }))
    .filter((x) => x.list.length > 0);

  const cinemaHasShows = (id: string) => applyBase(cityShows, filters, id).length > 0;
  const filtersActive = filters.length > 0;

  // scroll to a film row after "TICKETS" in the Kategorien view
  const [scrollTo, setScrollTo] = useState<string | null>(null);
  useEffect(() => {
    if (!scrollTo || view !== 'spielzeit') return;
    document.getElementById(`film-${scrollTo}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setScrollTo(null);
  }, [scrollTo, view]);

  return (
    <>
      <SiteHeader cityName={cityObj.name} onCityClick={() => setDrawer('city')} />
      <div className="wrap">
        <div className="cinema-chips">
          <button className={`chip ${cinemaFilter === 'all' ? 'active' : ''}`} onClick={() => setCinemaFilter('all')}>
            <IconPin size={16} /> Alle Kinos
          </button>
          {cityCinemas.map((c) => {
            const has = cinemaHasShows(c.id);
            return (
              <button
                key={c.id}
                className={`chip ${cinemaFilter === c.id ? 'active' : ''} ${!has && cinemaFilter !== c.id ? 'disabled' : ''}`}
                disabled={!has && cinemaFilter !== c.id}
                onClick={() => setCinemaFilter(c.id)}
              >
                {cinemaFilter === c.id && <IconPin size={16} />} {c.name}
              </button>
            );
          })}
          {cityCinemas.length === 0 && <span className="chip disabled">Keine Kinos in dieser Stadt (Demo-Daten nur für Aachen)</span>}
        </div>

        <div className="prog-toolbar">
          <span>Unser aktuelles Programm</span>
          <div className="segmented">
            <button className={view === 'spielzeit' ? 'on' : ''} onClick={() => update({ view: null })}><IconLines /> Spielzeit</button>
            <button className={view === 'kategorien' ? 'on' : ''} onClick={() => update({ view: 'kategorien' })}><IconClapper /> Kategorien</button>
          </div>
          {view === 'spielzeit' ? (
            <div className="right">
              {date && dateMode === 'heute' ? (
                <button className="btn-ghost-sm on" onClick={() => update({ performancesFilters: null, dateMode: null })}>Heute <IconClose size={16} /></button>
              ) : (
                <button className="btn-ghost-sm" onClick={() => update({ performancesFilters: todayIso, dateMode: null })}>Heute</button>
              )}
              {date && dateMode === 'kalender' ? (
                <span className="btn-ghost-sm on split">
                  <button onClick={() => setDrawer('calendar')}><IconCalendar /> Kalender</button>
                  <button aria-label="Datum zurücksetzen" onClick={() => update({ performancesFilters: null, dateMode: null })}><IconClose size={16} /></button>
                </span>
              ) : (
                <button className="btn-ghost-sm" onClick={() => setDrawer('calendar')}><IconCalendar /> Kalender</button>
              )}
              {filtersActive ? (
                <>
                  <button className="filter" onClick={() => setDrawer('filter')}><IconSliders size={16} /> Filter aktiv</button>
                  <button className="filter" onClick={() => update({ releaseFilters: null })}>Filter zurücksetzen</button>
                </>
              ) : (
                <button className="filter" onClick={() => setDrawer('filter')}>Programm filtern</button>
              )}
            </div>
          ) : <div />}
        </div>

        {view === 'spielzeit' && (
          <>
            {byFilm.map(({ film, list }) => (
              <FilmRow key={film.id} filmId={film.id} list={list} onPick={(id, cin) => openShow(id, cin)} />
            ))}
            {byFilm.length === 0 && (
              <div className="prog-empty">
                <b>Keine Vorstellungen gefunden.</b>
                <p>Für deine Auswahl gibt es leider keine Vorstellungen. Ändere das Datum oder setze die Filter zurück.</p>
              </div>
            )}
          </>
        )}
      </div>

      {view === 'kategorien' && (
        <div className="cat-view">
          {[
            ...CATEGORY_SECTIONS,
            ...cityCinemas.map((c) => ({ title: `Filme im ${c.name}`, test: (s: Showtime) => s.cinemaId === c.id })),
          ].map((sec) => {
            const list = films.filter((f) =>
              cityShows.some((s) => s.filmId === f.id && (cinemaFilter === 'all' || s.cinemaId === cinemaFilter) && sec.test(s)),
            );
            if (list.length === 0) return null;
            return (
              <CategorySection
                key={sec.title}
                title={sec.title}
                films={list}
                onTickets={(id) => { update({ view: null }); setScrollTo(id); }}
              />
            );
          })}
        </div>
      )}

      <footer className="site-footer"><div className="wrap">Prototyp – Demo-Daten. Keine echten Buchungen.</div></footer>

      {view === 'spielzeit' && (
        <button className="fab" aria-label="Programm filtern" onClick={() => setDrawer('filter')}><IconSliders /></button>
      )}

      {drawer === 'city' && (
        <>
          <div className="drawer-backdrop" onClick={() => setDrawer(null)} />
          <aside className="drawer">
            <h3>Deine Stadt finden <button onClick={() => setDrawer(null)}><IconClose size={22} /></button></h3>
            <label>Stadtauswahl</label>
            <div className="select">
              <button onClick={() => setCityOpen((o) => !o)}>
                {cityObj.name} <IconChevronDown style={{ transform: cityOpen ? 'rotate(180deg)' : undefined }} />
              </button>
              {cityOpen && (
                <ul>
                  {cities.map((c) => (
                    <li key={c.slug}>
                      <button
                        className={c.slug === cityObj.slug ? 'on' : ''}
                        onClick={() => {
                          setCityOpen(false);
                          setDrawer(null);
                          setCinemaFilter('all');
                          navigate(`/${c.slug}/programm`);
                        }}
                      >
                        <IconPin size={14} /> {c.name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <button className="close-pill" onClick={() => setDrawer(null)}>SCHLIESSEN <IconClose size={16} /></button>
          </aside>
        </>
      )}

      {drawer === 'calendar' && (
        <CalendarDrawer
          value={dateMode === 'kalender' ? date : null}
          todayIso={todayIso}
          onClose={() => setDrawer(null)}
          onPick={(d) => { update({ performancesFilters: d, dateMode: d ? 'kalender' : null }); setDrawer(null); }}
        />
      )}

      {drawer === 'filter' && (
        <FilterDrawer
          initial={filters}
          countFor={(keys) => applyBase(cityShows, keys).length}
          onClose={() => setDrawer(null)}
          onSave={(keys) => { update({ releaseFilters: keys.join(',') || null }); setDrawer(null); }}
        />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */

function SideDrawer({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <>
      <div className="side-backdrop" onClick={onClose} />
      <aside className="side-drawer" role="dialog" aria-label={title}>
        <div className="sd-head">
          <h3>{title}</h3>
          <button onClick={onClose} aria-label="Schließen"><IconClose size={24} /></button>
        </div>
        {children}
      </aside>
    </>
  );
}

function DrawerFooter({ primary, onPrimary, onReset, onClose, icon }: {
  primary: string; onPrimary: () => void; onReset: () => void; onClose: () => void; icon: React.ReactNode;
}) {
  return (
    <div className="sd-foot">
      <button className="sd-primary" onClick={onPrimary}>{icon} {primary}</button>
      <button className="sd-reset" onClick={onReset}>Zurücksetzen</button>
      <button className="sd-close" onClick={onClose}><IconClose size={18} /> SCHLIESSEN</button>
    </div>
  );
}

function CalendarDrawer({ value, todayIso, onPick, onClose }: {
  value: string | null; todayIso: string; onPick: (d: string | null) => void; onClose: () => void;
}) {
  const t = parseIso(todayIso);
  const [sel, setSel] = useState<string>(value ?? todayIso);
  const [month, setMonth] = useState(() => {
    const d = parseIso(value ?? todayIso);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const isCurrentMonth = month.getFullYear() === t.getFullYear() && month.getMonth() === t.getMonth();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const lead = (month.getDay() + 6) % 7; // Monday first
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  return (
    <SideDrawer title="Datum auswählen" onClose={onClose}>
      <div className="cal-head">
        <button disabled={isCurrentMonth} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Vorheriger Monat"><IconChevronLeft /></button>
        <b>{MONTHS_LONG[month.getMonth()]} {month.getFullYear()}</b>
        <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Nächster Monat"><IconChevronRight /></button>
      </div>
      <div className="cal-grid">
        {['MO', 'DI', 'MI', 'DO', 'FR', 'SA', 'SO'].map((d) => <span key={d} className="wd">{d}</span>)}
        {cells.map((n, i) => {
          if (n === null) return <span key={`e${i}`} />;
          const iso = isoDate(new Date(month.getFullYear(), month.getMonth(), n));
          const past = iso < todayIso;
          return (
            <button
              key={iso}
              disabled={past}
              className={`${iso === sel ? 'sel' : ''} ${iso === todayIso ? 'today' : ''}`}
              onClick={() => setSel(iso)}
            >
              {n}
            </button>
          );
        })}
      </div>
      <DrawerFooter
        primary="TAG AUSWÄHLEN"
        icon={<IconCalendar size={14} />}
        onPrimary={() => onPick(sel)}
        onReset={() => onPick(null)}
        onClose={onClose}
      />
    </SideDrawer>
  );
}

function FilterDrawer({ initial, countFor, onSave, onClose }: {
  initial: string[]; countFor: (keys: string[]) => number; onSave: (keys: string[]) => void; onClose: () => void;
}) {
  const [sel, setSel] = useState<string[]>(initial);
  const toggle = (k: string) => setSel((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]));
  return (
    <SideDrawer title="Programm filtern" onClose={onClose}>
      <div className="flt-groups">
        {FILTER_GROUPS.map((g) => (
          <section key={g.title}>
            <h5>{g.title}</h5>
            <div className="flt-chips">
              {g.items.map((i) => {
                const on = sel.includes(i.key);
                const disabled = !on && countFor([...sel, i.key]) === 0;
                return (
                  <button key={i.key} className={on ? 'on' : ''} disabled={disabled} onClick={() => toggle(i.key)}>
                    {i.label}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <DrawerFooter
        primary="FILTER SPEICHERN"
        icon={<IconSliders size={14} />}
        onPrimary={() => onSave(sel)}
        onReset={() => setSel([])}
        onClose={onClose}
      />
    </SideDrawer>
  );
}

function CategorySection({ title, films: list, onTickets }: { title: string; films: Film[]; onTickets: (filmId: string) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [canNext, setCanNext] = useState(false);
  const [canPrev, setCanPrev] = useState(false);
  const measure = () => {
    const el = track.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 2);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  };
  useEffect(measure, [list.length]);
  const page = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * 234 * 3, behavior: 'smooth' });
  return (
    <section className="cat-section">
      <div className="wrap">
        <h2>{title}</h2>
        <div className="cat-slider">
          {canPrev && <button className="cat-nav prev" onClick={() => page(-1)} aria-label="Zurück"><IconChevronLeft /></button>}
          <div className="cat-track" ref={track} onScroll={measure}>
            {list.map((f) => (
              <div className="cat-card" key={f.id}>
                <Poster film={f}>
                  {f.badge && <span className="badge">{f.badge}</span>}
                  <span className="fav"><IconHeart /></span>
                </Poster>
                <div className="cat-actions">
                  <button className="cat-tickets" onClick={() => onTickets(f.id)}><IconTicket size={18} /> TICKETS</button>
                  <span className="cat-info" title={`${f.durationMin} Min · FSK ${f.fsk} · ${f.genre}`}><IconInfo size={20} /></span>
                </div>
              </div>
            ))}
          </div>
          {canNext && <button className="cat-nav next" onClick={() => page(1)} aria-label="Weiter"><IconChevronRight /></button>}
        </div>
      </div>
    </section>
  );
}

function FilmRow({ filmId, list, onPick }: { filmId: string; list: Showtime[]; onPick: (showId: string, cinemaId: string) => void }) {
  const film = films.find((f) => f.id === filmId)!;
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? list : list.slice(0, 9);
  return (
    <div className="film-row" id={`film-${film.id}`}>
      <div>
        <Poster film={film}>
          {film.badge && <span className="badge">{film.badge}</span>}
          <span className="fav"><IconHeart /></span>
        </Poster>
        <div className="film-title">{film.title}</div>
        <div className="film-meta">
          <span>{film.week}. Woche</span>
          <span>{film.durationMin}´</span>
          <span className={`fsk f${film.fsk}`}>FSK {film.fsk}</span>
          <span>{film.genre}</span>
        </div>
        <div className="film-links"><span>▶ Trailer</span><span>Details <IconChevronRight size={12} /></span></div>
      </div>
      <div>
        <div className="show-grid">
          {visible.map((s) => {
            const aud = getAuditorium(s.auditoriumId);
            const cin = getCinema(s.cinemaId);
            return (
              <div className="show-cell" key={s.id}>
                <div className="top">
                  <span className="daytag">{dayLabel(s.date)}</span>
                  <span>{aud.name}, {cin.shortName}</span>
                </div>
                <Link
                  to={`/checkout/${s.cinemaId}/${s.id}`}
                  className="screening-card"
                  onClick={(e) => { e.preventDefault(); onPick(s.id, s.cinemaId); }}
                >
                  <span className={`fmt ${s.format === '3D' ? 'd3' : ''}`}>{s.format}</span>
                  <span className="time">{s.time}</span>
                  {s.ov && <span className="ov"><b>OV</b> {s.ov}</span>}
                  {s.features.length > 0 && <span className="feat">{s.features.map((f) => <span key={f}>{f}</span>)}</span>}
                </Link>
                <div className="below">
                  {s.label === 'ULTIMATE' && <span className="ultimate-tag">ULTIMATE.</span>}
                  {s.label === 'PREMIUM' && <span className="premium-tag"><IconStar /> PREMIUM</span>}
                  {s.barrierFree && <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}><IconWheelchair /> Barrierefrei</span>}
                </div>
              </div>
            );
          })}
        </div>
        {list.length > 9 && !expanded && (
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="more-btn" onClick={() => setExpanded(true)}>
              + {list.length - 9} weitere <IconChevronRight size={12} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
