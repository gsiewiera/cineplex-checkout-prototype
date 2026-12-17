// Customer wallet: vouchers and loyalty status that belong to a logged-in customer.
//
// In the target LSI system this comes from the backend as soon as the customer is logged in
// (vouchers are bound to the customer account). The prototype simulates that API: one async
// call per customer, with a short network delay, backed by localStorage so that a redeemed
// voucher is gone on the next booking. To connect the real system, replace the bodies of
// fetchCustomerWallet() and redeemVoucher() with HTTP calls; the UI only uses these two.

export interface Voucher {
  id: string;
  code: string;
  title: string;
  description: string;
  /** Share of the ticket price taken off, 0.5 = 50 %. Applies to every ticket of the booking. */
  ticketDiscount: number;
  validUntil: string; // YYYY-MM-DD
  source: string;
}

export interface LoyaltyTier {
  name: string;
  minPoints: number;
  /** Points per euro spent. */
  pointsPerEuro: number;
}

export interface CustomerWallet {
  vouchers: Voucher[];
  loyalty: {
    programName: string;
    tier: LoyaltyTier;
    nextTier: LoyaltyTier | null;
    points: number;
  };
}

export const LOYALTY_TIERS: LoyaltyTier[] = [
  { name: 'Bronze', minPoints: 0, pointsPerEuro: 10 },
  { name: 'Silber', minPoints: 1000, pointsPerEuro: 12 },
  { name: 'Gold', minPoints: 2500, pointsPerEuro: 15 },
];

const STORAGE_KEY = 'kino-prototype-wallet-v1';
const START_POINTS = 1240;

const DEMO_VOUCHERS: Voucher[] = [
  {
    id: 'v-geburtstag',
    code: 'GEB-50-7Q2K',
    title: 'Geburtstags-Gutschein',
    description: '50 % Rabatt auf alle Tickets dieser Buchung',
    ticketDiscount: 0.5,
    validUntil: '2027-01-31',
    source: 'Geschenk zum Geburtstag',
  },
  {
    id: 'v-treue',
    code: 'TREUE-50-M8XD',
    title: 'Treue-Gutschein',
    description: '50 % Rabatt auf alle Tickets dieser Buchung',
    ticketDiscount: 0.5,
    validUntil: '2027-03-15',
    source: 'Prämie für 10 Kinobesuche',
  },
];

interface StoredWallet {
  usedVoucherIds: string[];
  points: number;
}

function readAll(): Record<string, StoredWallet> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as Record<string, StoredWallet>;
  } catch {
    return {};
  }
}

function read(email: string): StoredWallet {
  return readAll()[email.toLowerCase()] ?? { usedVoucherIds: [], points: START_POINTS };
}

function write(email: string, w: StoredWallet) {
  const all = readAll();
  all[email.toLowerCase()] = w;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

export function tierFor(points: number): { tier: LoyaltyTier; nextTier: LoyaltyTier | null } {
  let i = 0;
  LOYALTY_TIERS.forEach((t, n) => { if (points >= t.minPoints) i = n; });
  return { tier: LOYALTY_TIERS[i], nextTier: LOYALTY_TIERS[i + 1] ?? null };
}

export function pointsFor(total: number, tier: LoyaltyTier): number {
  return Math.round(total * tier.pointsPerEuro);
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Loads the vouchers and loyalty status bound to the customer account. */
export async function fetchCustomerWallet(email: string): Promise<CustomerWallet> {
  await delay(450);
  const w = read(email);
  return {
    vouchers: DEMO_VOUCHERS.filter((v) => !w.usedVoucherIds.includes(v.id)),
    loyalty: { programName: 'PLUS', ...tierFor(w.points), points: w.points },
  };
}

/** Marks the voucher as used and books the loyalty points of the order. */
export async function redeemVoucher(email: string, voucherId: string | null, earnedPoints: number): Promise<void> {
  const w = read(email);
  write(email, {
    usedVoucherIds: voucherId ? [...w.usedVoucherIds, voucherId] : w.usedVoucherIds,
    points: w.points + earnedPoints,
  });
}

/** Prototype only: gives the vouchers back (button on the account page). */
export function resetWallet(email: string) {
  write(email, { usedVoucherIds: [], points: read(email).points });
}
