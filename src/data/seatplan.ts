import type { Auditorium, Showtime } from './catalog';

export type SeatArea = 'parkett' | 'loge';

export interface Seat {
  id: string; // `${row}-${number}`
  row: number;
  number: number;
  /** Column in the grid (0 = leftmost). Seat numbers run right-to-left, like the original. */
  col: number;
  area: SeatArea;
  wheelchair: boolean;
  occupied: boolean;
}

export interface SeatPlan {
  rows: number;
  cols: number;
  seats: Seat[];
}

interface LayoutDef {
  rows: { count: number; offset: number }[];
  logeFromRow: number;
  wheelchairInLastRow: number;
}

const layouts: Record<Auditorium['layout'], LayoutDef> = {
  // Tower 6 as seen on the real site: 9 rows x 16, last row 18 seats, 2 wheelchair places.
  tower: {
    rows: [...Array(9).fill({ count: 16, offset: 2 }), { count: 18, offset: 0 }],
    logeFromRow: 8,
    wheelchairInLastRow: 2,
  },
  eden: {
    rows: [...Array(8).fill({ count: 14, offset: 1 }), { count: 16, offset: 0 }],
    logeFromRow: 7,
    wheelchairInLastRow: 2,
  },
  small: {
    rows: [...Array(6).fill({ count: 10, offset: 1 }), { count: 12, offset: 0 }],
    logeFromRow: 6,
    wheelchairInLastRow: 2,
  },
};

// Deterministic PRNG so a showtime always shows the same occupancy.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function buildSeatPlan(show: Showtime, auditorium: Auditorium, extraOccupied: string[] = []): SeatPlan {
  const def = layouts[auditorium.layout];
  const rnd = mulberry32(hash(show.id));
  const hour = Number(show.time.slice(0, 2));
  // evening shows are fuller
  const fill = hour >= 19 ? 0.72 : hour >= 16 ? 0.5 : 0.3;
  const cols = Math.max(...def.rows.map((r) => r.count + r.offset));
  const seats: Seat[] = [];

  def.rows.forEach((r, ri) => {
    const row = ri + 1;
    const isLast = ri === def.rows.length - 1;
    // middle rows fill up first
    const rowFill = fill + (row > 2 && row < def.rows.length - 1 ? 0.15 : -0.1);
    for (let i = 0; i < r.count; i++) {
      const col = r.offset + i;
      const number = r.count - i; // right-to-left numbering
      const wheelchair = isLast && i >= r.count - def.wheelchairInLastRow;
      const id = `${row}-${number}`;
      seats.push({
        id,
        row,
        number,
        col,
        area: row >= def.logeFromRow ? 'loge' : 'parkett',
        wheelchair,
        occupied: !wheelchair && (rnd() < rowFill || extraOccupied.includes(id)),
      });
    }
  });

  return { rows: def.rows.length, cols, seats };
}

/**
 * Rule from the original: "Es dürfen keine Einzelplatz-Lücken entstehen".
 * Returns true if the proposed selection leaves a single free seat isolated
 * between blocked seats (occupied, selected or the row end) in any affected row.
 */
export function createsSingleGap(plan: SeatPlan, selected: string[]): boolean {
  const rows = new Set(plan.seats.filter((s) => selected.includes(s.id)).map((s) => s.row));
  for (const row of rows) {
    const rowSeats = plan.seats.filter((s) => s.row === row).sort((a, b) => a.col - b.col);
    const free = (s: Seat | undefined) => !!s && !s.occupied && !selected.includes(s.id) && !s.wheelchair;
    for (let i = 0; i < rowSeats.length; i++) {
      const s = rowSeats[i];
      if (!free(s)) continue;
      const left = rowSeats[i - 1];
      const right = rowSeats[i + 1];
      const leftBlocked = !left || !free(left);
      const rightBlocked = !right || !free(right);
      const touchesSelection = (left && selected.includes(left.id)) || (right && selected.includes(right.id));
      if (leftBlocked && rightBlocked && touchesSelection) return true;
    }
  }
  return false;
}

/**
 * After the first seat is picked, the original only keeps seats directly next to the
 * current selection (same row) active; everything else is dimmed.
 */
export function selectableSeatIds(plan: SeatPlan, selected: string[]): Set<string> | null {
  if (selected.length === 0) return null; // everything selectable
  const sel = plan.seats.filter((s) => selected.includes(s.id));
  const out = new Set<string>();
  for (const s of sel) {
    for (const n of plan.seats) {
      if (n.row === s.row && Math.abs(n.col - s.col) === 1 && !n.occupied && !selected.includes(n.id)) out.add(n.id);
    }
  }
  return out;
}
