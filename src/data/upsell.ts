// Upsell logic for the prototype (not part of the original cineplex.de flow):
// 1. seat upgrade Parkett -> Loge after "Weiter" on the seat plan,
// 2. a matching F&B product before the cart.
import { createsSingleGap, type Seat, type SeatPlan } from './seatplan';
import { products, type ProductKind } from './products';
import type { CartItem } from '../state/store';

export const LOGE_SURCHARGE = 1.5;

/**
 * Finds the best block of free Loge seats (same row, side by side) for the number of
 * selected seats. Returns null when the selection is already Loge, contains a
 * wheelchair place, or no suitable block exists.
 */
export function findSeatUpgrade(plan: SeatPlan, selected: string[]): Seat[] | null {
  const sel = plan.seats.filter((s) => selected.includes(s.id));
  const n = sel.length;
  if (n === 0 || sel.every((s) => s.area === 'loge') || sel.some((s) => s.wheelchair)) return null;

  const logeRows = Array.from(new Set(plan.seats.filter((s) => s.area === 'loge').map((s) => s.row))).sort((a, b) => a - b);
  let best: { seats: Seat[]; score: number } | null = null;
  const centerCol = (plan.cols - 1) / 2;

  logeRows.forEach((row, ri) => {
    const rowSeats = plan.seats.filter((s) => s.row === row).sort((a, b) => a.col - b.col);
    for (let i = 0; i + n <= rowSeats.length; i++) {
      const block = rowSeats.slice(i, i + n);
      const contiguous = block.every((s, k) => k === 0 || s.col === block[k - 1].col + 1);
      if (!contiguous || block.some((s) => s.occupied || s.wheelchair)) continue;
      if (createsSingleGap(plan, block.map((s) => s.id))) continue;
      const mid = (block[0].col + block[n - 1].col) / 2;
      // prefer the middle of the row and the first Loge row (closest to the screen)
      const score = Math.abs(mid - centerCol) + ri * 1.5;
      if (!best || score < best.score) best = { seats: block, score };
    }
  });
  return best ? (best as { seats: Seat[] }).seats : null;
}

export interface FnbOffer {
  id: string;
  art: 'cola' | 'popcorn';
  headline: string;
  text: string;
  item: Omit<CartItem, 'key' | 'qty'>;
  label: string;
}

const kindOf = (productId: string): ProductKind | undefined =>
  products.find((p) => productId === p.id || productId.startsWith(`${p.id}-`))?.kind;

/** Picks one F&B upsell for the current basket, or null. */
export function findFnbOffer(items: CartItem[]): FnbOffer | null {
  if (items.length === 0) return null;
  const kinds = items.map((i) => kindOf(i.productId));
  const has = (k: ProductKind) => kinds.includes(k);
  const hasDrink = has('drink') || has('beer') || has('wine') || has('menu');
  const hasSnack = has('popcorn') || has('nachos') || has('menu');

  if ((has('popcorn') || has('nachos')) && !hasDrink) {
    const snack = has('popcorn') ? 'Popcorn' : 'Nachos';
    return {
      id: 'cola',
      art: 'cola',
      headline: `${snack} ohne Cola? Das wäre doch schade!`,
      text: `Nichts passt besser zu salzig-süßem Kinogenuss als eine eiskalte Coca-Cola. Wir stellen sie dir direkt zu deinem ${snack} – ohne Anstehen.`,
      item: { productId: 'coca-cola-05', name: 'Coca-Cola', unitPrice: 3.2, detail: '0,5l' },
      label: 'Coca-Cola 0,5l',
    };
  }
  if (has('drink') && !hasSnack) {
    return {
      id: 'popcorn',
      art: 'popcorn',
      headline: 'Durst gelöscht – und der kleine Hunger?',
      text: 'Frisch gepopptes, warmes Popcorn gehört einfach zum Film dazu. Gönn dir eine Portion und genieß den Film mit allen Sinnen.',
      item: { productId: 'popcorn-suess-normal', name: 'Popcorn süß', unitPrice: 6.2, detail: 'normal' },
      label: 'Popcorn süß, normal',
    };
  }
  return null;
}
