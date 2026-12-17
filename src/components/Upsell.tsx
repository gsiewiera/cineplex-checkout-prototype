import { useEffect } from 'react';
import type { Seat, SeatPlan } from '../data/seatplan';
import { IconCheck, IconClose } from './Icons';

/* ------------------------------------------------------------------ */
/* Illustrations (own artwork)                                         */
/* ------------------------------------------------------------------ */

/** Relaxed guest in a wide Loge recliner, legs up, popcorn in hand, screen glow. */
export function ComfortSeatArt() {
  return (
    <svg viewBox="0 -110 480 580" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Entspannter Gast im Loge-Sessel">
      <defs>
        <radialGradient id="ua-screen" cx="50%" cy="0%" r="90%">
          <stop offset="0" stopColor="#9fe4ff" stopOpacity=".55" />
          <stop offset=".55" stopColor="#1c3550" stopOpacity=".35" />
          <stop offset="1" stopColor="#0b0c10" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ua-seat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3ccfef" />
          <stop offset="1" stopColor="#1689a8" />
        </linearGradient>
        <linearGradient id="ua-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#14161c" />
          <stop offset="1" stopColor="#050608" />
        </linearGradient>
      </defs>
      <rect y="-120" width="480" height="600" fill="#0b0c10" />
      <rect width="480" height="360" fill="url(#ua-screen)" />
      <path d="M60 18 Q240 -8 420 18 L412 34 Q240 10 68 34Z" fill="#dff6ff" opacity=".85" />
      <rect y="250" width="480" height="230" fill="url(#ua-floor)" />
      {/* light beam */}
      <path d="M240 0 L120 250 L360 250Z" fill="#bfefff" opacity=".05" />

      {/* recliner: backrest, seat, extended footrest, armrests */}
      <g>
        <path d="M70 120 q-6 -40 30 -44 l70 -4 q30 0 32 30 l10 120 h-130z" fill="url(#ua-seat)" />
        <rect x="86" y="96" width="98" height="60" rx="22" fill="#5fdcf5" opacity=".35" />
        <path d="M80 222 h250 q22 0 22 20 v8 h-282z" fill="#178fae" />
        <path d="M200 206 h170 q26 0 26 18 v14 h-196z" fill="url(#ua-seat)" />
        <rect x="64" y="190" width="150" height="26" rx="13" fill="#127a95" />
        <rect x="72" y="250" width="16" height="30" fill="#0d4e60" />
        <rect x="360" y="238" width="14" height="40" fill="#0d4e60" />
        {/* cup holder with drink */}
        <rect x="52" y="168" width="34" height="14" rx="5" fill="#0d4e60" />
        <path d="M58 130 h22 l-3 42 h-16z" fill="#d8101c" />
        <rect x="56" y="124" width="26" height="8" rx="2" fill="#eee" />
        <path d="M74 112 l-4 14" stroke="#ddd" strokeWidth="3" />
      </g>

      {/* guest */}
      <g>
        {/* legs on the footrest */}
        <path d="M200 192 q60 -8 150 2 q14 2 14 14 q0 10 -14 10 q-80 -2 -150 4z" fill="#2b3b66" />
        <ellipse cx="372" cy="204" rx="16" ry="10" fill="#f4f4f4" />
        {/* torso leaning back */}
        <path d="M120 120 q30 -12 64 0 l22 80 q-46 14 -90 -2z" fill="#ff7a45" />
        {/* arm holding popcorn */}
        <path d="M178 140 q30 10 44 34" stroke="#ff7a45" strokeWidth="18" strokeLinecap="round" fill="none" />
        <circle cx="226" cy="176" r="9" fill="#f1c7a3" />
        {/* popcorn bucket */}
        <g transform="translate(214 128)">
          <path d="M0 18 h34 l-5 40 h-24z" fill="#c8102e" />
          <path d="M8 18 l2 40 M17 18 v40 M26 18 l-2 40" stroke="#fff" strokeWidth="2.4" opacity=".85" />
          {[3, 10, 17, 24, 31, 7, 14, 21, 28].map((x, i) => (
            <circle key={i} cx={x} cy={i < 5 ? 16 : 9} r="5.5" fill="#fff6dc" stroke="#e9d6a2" strokeWidth=".8" />
          ))}
        </g>
        {/* head, relaxed smile, closed eyes */}
        <circle cx="146" cy="92" r="28" fill="#f1c7a3" />
        <path d="M120 82 q22 -30 54 -6 q-10 -22 -30 -22 q-22 0 -24 28z" fill="#3a2414" />
        <path d="M136 94 q5 4 10 0 M152 94 q5 4 10 0" stroke="#3a2414" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M140 106 q9 8 18 0" stroke="#a5502c" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      </g>

      {/* comfort sparkles */}
      {[[300, 120], [330, 92], [270, 84]].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y - 9} l3 6 6 3 -6 3 -3 6 -3 -6 -6 -3 6 -3z`} fill="#fffc00" opacity={0.9 - i * 0.2} />
      ))}
    </svg>
  );
}

/** Popcorn bucket and a Coca-Cola cup coming together, "+" between them. */
export function ComboArt({ focus }: { focus: 'cola' | 'popcorn' }) {
  const cola = (
    <g>
      <path d="M0 30 h64 l-8 110 h-48z" fill="#d8101c" />
      <path d="M6 62 q26 14 52 0" stroke="#fff" strokeWidth="5" fill="none" />
      <rect x="-4" y="20" width="72" height="14" rx="4" fill="#f1f1f1" />
      <path d="M40 22 l10 -26" stroke="#f1f1f1" strokeWidth="6" strokeLinecap="round" />
      {[[16, 96], [38, 112], [26, 126]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3" fill="#fff" opacity=".5" />)}
    </g>
  );
  const popcorn = (
    <g>
      <path d="M0 40 h84 l-12 104 h-60z" fill="#c8102e" />
      <path d="M18 40 l6 104 M42 40 v104 M66 40 l-6 104" stroke="#fff" strokeWidth="6" opacity=".9" />
      {[6, 20, 34, 48, 62, 76, 13, 27, 41, 55, 69, 20, 34, 48, 62].map((x, i) => (
        <circle key={i} cx={x + 2} cy={i < 6 ? 36 : i < 11 ? 22 : 10} r="11" fill="#fff6dc" stroke="#e9d6a2" strokeWidth="1.5" />
      ))}
    </g>
  );
  const highlight = focus === 'cola' ? 'right' : 'left';
  return (
    <svg viewBox="0 -90 480 480" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Popcorn und Coca-Cola">
      <defs>
        <radialGradient id="ua-spot" cx="50%" cy="45%" r="60%">
          <stop offset="0" stopColor="#ffd34d" stopOpacity=".35" />
          <stop offset="1" stopColor="#ffd34d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect y="-100" width="480" height="500" fill="#121318" />
      <circle cx={highlight === 'right' ? 330 : 150} cy="150" r="150" fill="url(#ua-spot)" />
      <g transform="translate(96 90)">{popcorn}</g>
      <g transform="translate(298 96)">{cola}</g>
      <g transform="translate(240 160)">
        <circle r="26" fill="#007aca" />
        <path d="M-11 0 h22 M0 -11 v22" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      </g>
      {[[70, 60], [410, 70], [400, 250], [60, 240]].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y - 8} l3 5 5 3 -5 3 -3 5 -3 -5 -5 -3 5 -3z`} fill="#fffc00" opacity=".8" />
      ))}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Modal shell                                                         */
/* ------------------------------------------------------------------ */

export function UpsellModal({ art, badge, title, children, accept, decline, onAccept, onDecline }: {
  art: React.ReactNode; badge: string; title: string; children: React.ReactNode;
  accept: string; decline: string; onAccept: () => void; onDecline: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onDecline();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDecline]);
  return (
    <div className="upsell-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="upsell">
        <button className="upsell-x" onClick={onDecline} aria-label="Schließen"><IconClose size={22} /></button>
        <div className="upsell-art">{art}</div>
        <div className="upsell-body">
          <span className="upsell-badge">{badge}</span>
          <h2>{title}</h2>
          {children}
          <button className="btn-primary upsell-accept" onClick={onAccept}><IconCheck size={14} /> {accept}</button>
          <button className="upsell-decline" onClick={onDecline}>{decline}</button>
        </div>
      </div>
    </div>
  );
}

/** Tiny seat map: current selection vs. proposed Loge seats. */
export function MiniSeatMap({ plan, current, proposal }: { plan: SeatPlan; current: string[]; proposal: Seat[] }) {
  const P = 12;
  const prop = new Set(proposal.map((s) => s.id));
  return (
    <svg viewBox={`-2 -14 ${plan.cols * P + 4} ${plan.rows * P + 18}`} className="mini-map" aria-hidden>
      <path d={`M0 -6 Q${(plan.cols * P) / 2} -14 ${plan.cols * P} -6`} stroke="#fff" strokeWidth="1.5" fill="none" opacity=".7" />
      {plan.seats.map((s) => {
        const isCur = current.includes(s.id);
        const isProp = prop.has(s.id);
        const fill = isProp ? '#3ccfef' : isCur ? '#4fbb6e' : s.occupied ? '#555' : s.area === 'loge' ? 'rgba(60,207,239,.35)' : 'rgba(41,145,241,.35)';
        return <rect key={s.id} x={s.col * P + 1} y={(s.row - 1) * P + 1} width={P - 3} height={P - 3} rx="2" fill={fill} stroke={isProp ? '#fffc00' : isCur ? '#fff' : 'none'} strokeWidth={isProp ? 2 : 1.2} />;
      })}
    </svg>
  );
}
