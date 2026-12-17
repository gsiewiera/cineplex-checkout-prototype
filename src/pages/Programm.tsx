import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { SiteHeader } from '../components/Layout';
import { Poster } from '../components/Art';
import {
  cinemas, cities, dayLabel, films, getAuditorium, getCinema, isoDate, showtimes, today,
} from '../data/catalog';
import {
  IconCalendar, IconChevronDown, IconChevronRight, IconClapper, IconClose, IconHeart, IconLines, IconPin,
  IconSliders, IconStar, IconWheelchair,
} from '../components/Icons';

export default function Programm() {
  const { city = 'aachen' } = useParams();
  const navigate = useNavigate();
  const [cinemaFilter, setCinemaFilter] = useState<string | 'all'>('all');
  const [drawer, setDrawer] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);
  const cityObj = cities.find((c) => c.slug === city) ?? cities[0];
  const cityCinemas = cinemas.filter((c) => c.city === cityObj.slug);

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const todayIso = isoDate(today());

  const byFilm = useMemo(() => {
    return films
      .map((f) => {
        const list = showtimes
          .filter((s) => s.filmId === f.id && cityCinemas.some((c) => c.id === s.cinemaId))
          .filter((s) => cinemaFilter === 'all' || s.cinemaId === cinemaFilter)
          .filter((s) => {
            if (s.date !== todayIso) return true;
            const [h, m] = s.time.split(':').map(Number);
            return h * 60 + m > nowMinutes - 15;
          })
          .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
        return { film: f, list };
      })
      .filter((x) => x.list.length > 0);
  }, [cinemaFilter, cityCinemas, nowMinutes, todayIso]);

  return (
    <>
      <SiteHeader cityName={cityObj.name} onCityClick={() => setDrawer(true)} />
      <div className="wrap">
        <div className="cinema-chips">
          <button className={`chip ${cinemaFilter === 'all' ? 'active' : ''}`} onClick={() => setCinemaFilter('all')}>
            <IconPin size={16} /> Alle Kinos
          </button>
          {cityCinemas.map((c) => (
            <button key={c.id} className={`chip ${cinemaFilter === c.id ? 'active' : ''}`} onClick={() => setCinemaFilter(c.id)}>
              {cinemaFilter === c.id && <IconPin size={16} />} {c.name}
            </button>
          ))}
          {cityCinemas.length === 0 && <span className="chip disabled">Keine Kinos in dieser Stadt (Demo-Daten nur für Aachen)</span>}
        </div>

        <div className="prog-toolbar">
          <span>Unser aktuelles Programm</span>
          <div className="segmented">
            <button className="on"><IconLines /> Spielzeit</button>
            <button><IconClapper /> Kategorien</button>
          </div>
          <div className="right">
            <button className="btn-ghost-sm">Heute</button>
            <button className="btn-ghost-sm"><IconCalendar /> Kalender</button>
            <b style={{ fontSize: 13, color: '#fff' }}>Programm filtern</b>
          </div>
        </div>

        {byFilm.map(({ film, list }) => (
          <FilmRow key={film.id} filmId={film.id} list={list} onPick={(id, cin) => navigate(`/checkout/${cin}/${id}`)} />
        ))}
      </div>

      <footer className="site-footer"><div className="wrap">Prototyp – Demo-Daten. Keine echten Buchungen.</div></footer>

      <button className="fab" aria-label="Programm filtern"><IconSliders /></button>

      {drawer && (
        <>
          <div className="drawer-backdrop" onClick={() => setDrawer(false)} />
          <aside className="drawer">
            <h3>Deine Stadt finden <button onClick={() => setDrawer(false)}><IconClose size={22} /></button></h3>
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
                          setDrawer(false);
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
            <button className="close-pill" onClick={() => setDrawer(false)}>SCHLIESSEN <IconClose size={16} /></button>
          </aside>
        </>
      )}
    </>
  );
}

function FilmRow({ filmId, list, onPick }: { filmId: string; list: typeof showtimes; onPick: (showId: string, cinemaId: string) => void }) {
  const film = films.find((f) => f.id === filmId)!;
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? list : list.slice(0, 9);
  return (
    <div className="film-row">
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
            <button className="btn-primary" style={{ width: 'auto', padding: '0 14px', borderRadius: 16 }} onClick={() => setExpanded(true)}>
              + {list.length - 9} weitere <IconChevronRight size={12} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
