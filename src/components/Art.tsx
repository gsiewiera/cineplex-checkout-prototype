// Simple generated illustrations so the prototype ships without third-party imagery.
import type { Film } from '../data/catalog';
import type { ProductKind } from '../data/products';

export function Poster({ film, children }: { film: Film; children?: React.ReactNode }) {
  const [a, b] = film.poster;
  return (
    <div className="poster" style={{ background: `radial-gradient(120% 80% at 60% 30%, ${b} 0%, ${a} 60%, #050505 100%)` }}>
      {film.posterUrl && <img className="pimg" src={/^https?:/.test(film.posterUrl) ? film.posterUrl : `${import.meta.env.BASE_URL}${film.posterUrl}`} alt={film.title} loading="lazy" />}
      {children}
      {!film.posterUrl && <div className="ptitle">{film.title}</div>}
    </div>
  );
}

const cup = (fill: string, label = '') => (
  <svg viewBox="0 0 40 40" width="100%" height="100%">
    <path d="M12 9h16l-2 27H14z" fill={fill} />
    <rect x="11" y="6" width="18" height="4" rx="1" fill="#ddd" />
    <path d="M22 2l-2 6" stroke="#333" strokeWidth="1.2" />
    {label && <text x="20" y="25" fontSize="5" textAnchor="middle" fill="#fff" fontWeight="700">{label}</text>}
  </svg>
);

export function ProductArt({ kind, name = '' }: { kind: ProductKind; name?: string }) {
  const n = name.toLowerCase();
  switch (kind) {
    case 'popcorn':
    case 'menu':
      return (
        <svg viewBox="0 0 40 40" width="100%" height="100%">
          <path d="M11 14h18l-2.5 23h-13z" fill="#c8102e" />
          <path d="M14 14l1 23M20 14v23M26 14l-1 23" stroke="#fff" strokeWidth="1.6" opacity=".8" />
          {[11, 15, 19, 23, 27, 13, 17, 21, 25].map((x, i) => (
            <circle key={i} cx={x + 1} cy={i < 5 ? 12 : 9} r="3" fill="#fff6dc" stroke="#e9d6a2" strokeWidth=".5" />
          ))}
          {kind === 'menu' && <g transform="translate(16 6) scale(.6)">{cup('#d8101c')}</g>}
        </svg>
      );
    case 'nachos':
      return (
        <svg viewBox="0 0 40 40" width="100%" height="100%">
          <rect x="7" y="18" width="26" height="15" rx="2" fill="#1b1b1b" />
          {[10, 16, 22, 27].map((x, i) => <path key={i} d={`M${x} 20l4-9 4 9z`} fill="#f2b632" />)}
          <ellipse cx="29" cy="22" rx="5" ry="3" fill="#f6c443" />
        </svg>
      );
    case 'dip':
      return (
        <svg viewBox="0 0 40 40" width="100%" height="100%">
          <ellipse cx="20" cy="24" rx="13" ry="8" fill="#eee" />
          <ellipse cx="20" cy="22" rx="11" ry="5.5" fill={n.includes('salsa') ? '#c9341b' : n.includes('sour') ? '#f6f4ea' : '#f3c330'} />
        </svg>
      );
    case 'drink': {
      const color = n.includes('fanta') ? '#f47a20' : n.includes('sprite') ? '#2aa84a' : n.includes('fuze') ? '#7cbf3a' : n.includes('wasser') || n.includes('vio') ? '#58a9e0' : n.includes('zero') ? '#111' : '#d8101c';
      return cup(color);
    }
    case 'beer':
      return (
        <svg viewBox="0 0 40 40" width="100%" height="100%">
          <path d="M17 4h6v6l3 5v21H14V15l3-5z" fill="#2f6e3a" />
          <rect x="14" y="20" width="12" height="8" fill="#f4f0e0" />
        </svg>
      );
    case 'wine':
      return (
        <svg viewBox="0 0 40 40" width="100%" height="100%">
          <path d="M18 3h4v8l3 5v20H15V16l3-5z" fill={n.includes('aperol') ? '#f36b21' : '#9bbf4a'} />
          <rect x="15" y="21" width="10" height="7" fill="#fff" />
        </svg>
      );
    case 'icecream':
      return (
        <svg viewBox="0 0 40 40" width="100%" height="100%">
          <rect x="13" y="6" width="14" height="22" rx="6" fill={n.includes('erdbeer') || n.includes('cherry') ? '#d6336c' : n.includes('cola') ? '#5a2d1a' : n.includes('lime') ? '#9bd43a' : '#6b3e22'} />
          <rect x="18.5" y="27" width="3" height="9" rx="1" fill="#e4c28f" />
        </svg>
      );
  }
}

/** Deterministic QR-like pattern (not a real QR code). */
export function FakeQr({ value, size = 124 }: { value: string; size?: number }) {
  const n = 25;
  let h = 0;
  for (const c of value) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const cells: JSX.Element[] = [];
  const finder = (x: number, y: number) => x < 7 && y < 7 || x >= n - 7 && y < 7 || x < 7 && y >= n - 7;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let on: boolean;
      if (finder(x, y)) {
        const fx = x >= n - 7 ? x - (n - 7) : x;
        const fy = y >= n - 7 ? y - (n - 7) : y;
        on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4);
      } else {
        h = (h * 1103515245 + 12345) >>> 0;
        on = (h >>> 16) % 2 === 0;
      }
      if (on) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />);
    }
  }
  return (
    <svg viewBox={`0 0 ${n} ${n}`} width={size} height={size} shapeRendering="crispEdges">
      <rect width={n} height={n} fill="#fff" />
      <g fill="#000">{cells}</g>
    </svg>
  );
}
