// "LSI Test" mode: a real basket and customer account on the LSI test server
// (Positive Cinema API). Seats are really locked on the server, F&B and vouchers are added to
// the server order, and the totals (incl. the automatic basket fee) come from the server.
// Payment is never started: after the simulated payment the order is deleted again, so the
// seats are released. Only used when LSI_TEST is on.
import { useEffect, useState } from 'react';
import { API } from './live';
import type { CustomerWallet, Voucher } from './customer';

const TOKEN_KEY = 'lsi-token';
const ORDER_KEY = 'lsi-order';

export interface LsiScreeningItem {
  id: string;
  seatId: string;
  ticketId: string | null;
  screeningId: string;
  name?: string;
  price: number;
  ticketPriceWithMandatoryExtraFees?: number;
  noDiscountPrice?: number;
  voucherNumber?: string | null;
  voucherName?: string | null;
  row?: string;
  seat?: string;
}
export interface LsiFbItem { id: string; articleId: string; name: string; quantity: number; price: number }
export interface LsiOrder {
  id: string;
  status: number;
  orderNumber?: string;
  dateTimeToLive?: string;
  valueToPay: number;
  totalValue?: number;
  totalEarnedPoints?: number;
  screeningItems: LsiScreeningItem[];
  fbItems: LsiFbItem[];
  defaultExtraFees?: { defaultExtraFeeName: string; defaultExtraFeePrice: number }[];
}
export interface LsiModifier {
  id: string; name: string; isRequired?: boolean; multiChoice?: boolean; multiChoiceMin?: number; multiChoiceMax?: number;
  itemList: { id: string; name: string; price?: number }[];
}
export interface LsiArticle {
  id: string; groupId: string; name: string; price: number; description?: string; graphics?: string[]; isLocked?: boolean;
  comboMinPrice?: number; subArticleList?: { id: string; name: string; price?: number }[]; modifierList?: LsiModifier[];
}
export interface LsiFbMenu { groupList: { id: string; name: string; parentGroupId?: string | null }[]; articleList: LsiArticle[] }
/** Choice for an article with a combo or modifiers (sizes, flavours, extras). */
export interface FbChoice { subArticleIds: string[]; modifierItemIds: string[] }
interface LsiTicket { id: string; name: string; price: number; priceWithMandatoryExtraFees: number; seatId: string }

// ----- tiny store so React components can follow the server order -------------------------

interface State { cinemaId: string | null; order: LsiOrder | null; busy: boolean; error: string | null }
let state: State = (() => {
  try {
    const s = JSON.parse(sessionStorage.getItem(ORDER_KEY) || 'null');
    if (s?.order) return { cinemaId: s.cinemaId, order: s.order, busy: false, error: null };
  } catch { /* ignore */ }
  return { cinemaId: null, order: null, busy: false, error: null };
})();
const listeners = new Set<() => void>();
function set(p: Partial<State>) {
  state = { ...state, ...p };
  sessionStorage.setItem(ORDER_KEY, JSON.stringify({ cinemaId: state.cinemaId, order: state.order }));
  listeners.forEach((l) => l());
}
export function useLsiOrder(): State {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  return state;
}
export const lsiOrderState = () => state;

// ----- HTTP ---------------------------------------------------------------------------------

export const lsiToken = () => sessionStorage.getItem(TOKEN_KEY);

async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = lsiToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(`${API}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  const data = text ? JSON.parse(text) : null;
  if (!r.ok) throw new Error(data?.error?.message || `LSI Test ${r.status}`);
  return data as T;
}

async function run<T>(fn: () => Promise<T>): Promise<T> {
  set({ busy: true, error: null });
  try {
    const out = await fn();
    set({ busy: false });
    return out;
  } catch (e) {
    set({ busy: false, error: (e as Error).message });
    throw e;
  }
}

// ----- basket -------------------------------------------------------------------------------

async function ensureOrder(cinemaId: string): Promise<LsiOrder> {
  if (state.order && state.cinemaId === cinemaId && state.order.status === 0) return state.order;
  const order = await api<LsiOrder>('POST', `/cinema/${cinemaId}/order`, { autoAssignClientMemberCard: !!lsiToken() });
  set({ cinemaId, order });
  return order;
}

/**
 * Puts exactly these seats into the server basket (locks them; removed seats are released).
 * The first `normal` seats get the standard ticket, the rest the cheapest reduced ticket.
 */
export function syncSeats(cinemaId: string, screeningId: string, seatIds: string[], normal: number) {
  return run(async () => {
    if (seatIds.length === 0 && !state.order) return null;
    const order = await ensureOrder(cinemaId);
    let items: { screeningId: string; seatId: string; ticketId?: string; id?: string }[] = [];
    if (seatIds.length) {
      const tickets = await api<LsiTicket[]>('GET', `/cinema/${cinemaId}/screening/${screeningId}/tickets?seatIds=${seatIds.join(',')}`);
      items = seatIds.map((seatId, i) => {
        const forSeat = tickets.filter((t) => t.seatId === seatId);
        const standard = forSeat[0];
        const reduced = forSeat.slice(1).sort((a, b) => a.priceWithMandatoryExtraFees - b.priceWithMandatoryExtraFees)[0] ?? standard;
        const existing = order.screeningItems.find((x) => x.seatId === seatId);
        return { ...(existing ? { id: existing.id } : {}), screeningId, seatId, ticketId: (i < normal ? standard : reduced)?.id };
      });
    }
    const updated = await api<LsiOrder>('PATCH', `/cinema/${cinemaId}/order/${order.id}/screeningitem`, items);
    set({ order: updated });
    return updated;
  });
}

export function addFb(cinemaId: string, articleId: string, choice?: FbChoice) {
  return run(async () => {
    const order = await ensureOrder(cinemaId);
    // plain articles are merged into one line; combos/modifiers always get their own line
    const existing = choice ? undefined : order.fbItems?.find((i) => i.articleId === articleId);
    const body: Record<string, unknown> = { articleId, quantity: 1 };
    if (choice?.subArticleIds.length) body.subArticleList = choice.subArticleIds.map((id) => ({ articleId: id }));
    if (choice?.modifierItemIds.length) body.modifierItemList = choice.modifierItemIds.map((id) => ({ modifierItemId: id }));
    const updated = existing
      ? await api<LsiOrder>('PATCH', `/cinema/${cinemaId}/order/${order.id}/fbitem/${existing.id}/quantity`, { quantity: existing.quantity + 1 })
      : await api<LsiOrder>('POST', `/cinema/${cinemaId}/order/${order.id}/fbitem`, body);
    set({ order: updated?.id ? updated : await api<LsiOrder>('GET', `/cinema/${cinemaId}/order/${order.id}`) });
  });
}

export function changeFbQty(cinemaId: string, itemId: string, quantity: number) {
  return run(async () => {
    const order = await ensureOrder(cinemaId);
    const updated = quantity > 0
      ? await api<LsiOrder>('PATCH', `/cinema/${cinemaId}/order/${order.id}/fbitem/${itemId}/quantity`, { quantity })
      : await api<LsiOrder>('DELETE', `/cinema/${cinemaId}/order/${order.id}/fbitem/${itemId}`);
    set({ order: updated ?? (await api<LsiOrder>('GET', `/cinema/${cinemaId}/order/${order.id}`)) });
  });
}

export function applyVoucher(cinemaId: string, voucherNumber: string) {
  return run(async () => {
    const order = await ensureOrder(cinemaId);
    const updated = await api<LsiOrder>('PUT', `/cinema/${cinemaId}/order/${order.id}/voucher`, { voucherNumber });
    set({ order: updated });
  });
}

export function removeVoucher(cinemaId: string, voucherNumber: string) {
  return run(async () => {
    const order = await ensureOrder(cinemaId);
    await api('DELETE', `/cinema/${cinemaId}/order/${order.id}/voucher`, { voucherNumber });
    set({ order: await api<LsiOrder>('GET', `/cinema/${cinemaId}/order/${order.id}`) });
  });
}

/** Deletes the server basket (releases the seats). Safe to call without a basket. */
export async function deleteOrder() {
  const { order, cinemaId } = state;
  set({ order: null, cinemaId: null, error: null });
  if (order && cinemaId) await api('DELETE', `/cinema/${cinemaId}/order/${order.id}`).catch(() => {});
}

export async function fetchFbMenu(cinemaId: string): Promise<LsiFbMenu> {
  return api<LsiFbMenu>('GET', `/cinema/${cinemaId}/fb`);
}

// ----- customer -----------------------------------------------------------------------------

export interface LsiUser { id: string; email: string; firstName: string; lastName: string }

/** Logs in on the test server; the token stays in this browser tab only. */
export async function lsiLogin(username: string, password: string): Promise<LsiUser> {
  const r = await api<{ token: string }>('POST', '/user/login', { username, password });
  sessionStorage.setItem(TOKEN_KEY, r.token);
  const user = await api<LsiUser>('GET', '/user');
  // an open basket gets the customer (and his membership card) assigned
  if (state.order && state.cinemaId) {
    const updated = await api<LsiOrder>('PUT', `/cinema/${state.cinemaId}/order/${state.order.id}`, {
      userFirstName: user.firstName, userLastName: user.lastName, userEmail: user.email, autoAssignClientMemberCard: true,
    }).catch(() => null);
    if (updated) set({ order: updated });
  }
  return user;
}

export function lsiLogout() {
  sessionStorage.removeItem(TOKEN_KEY);
}

interface AccountItems {
  vouchers: { id: string; name: string; description?: string; number: string; expiryDate?: string; usesLeft?: number; flgBlocked?: boolean; voucherGroupName?: string }[];
  cards: { id: string; name: string; number: string; pointsBalance?: number; collectedPoints?: number; batchName?: string }[];
}

/** Vouchers and loyalty card of the logged-in customer, in the prototype's wallet shape. */
export async function fetchLsiWallet(): Promise<CustomerWallet & { cardName: string | null }> {
  const a = await api<AccountItems>('GET', '/user/accountItems');
  const card = a.cards?.[0];
  const points = card?.pointsBalance ?? 0;
  const vouchers: Voucher[] = (a.vouchers ?? [])
    .filter((v) => !v.flgBlocked && (v.usesLeft ?? 1) > 0)
    .map((v) => ({
      id: v.number,
      code: v.number,
      title: v.name,
      description: v.description || v.voucherGroupName || 'Gutschein',
      ticketDiscount: 0, // the server calculates the discount
      validUntil: (v.expiryDate ?? '').slice(0, 10),
      source: v.voucherGroupName ?? '',
    }));
  return {
    vouchers,
    cardName: card ? card.name || card.batchName || 'Kundenkarte' : null,
    loyalty: { programName: card?.name ?? 'PLUS', tier: { name: card?.name ?? '–', minPoints: 0, pointsPerEuro: 0 }, nextTier: null, points },
  };
}

