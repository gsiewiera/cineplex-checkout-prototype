import { LIVE, LIVE_CURRENCY, LSI_TEST, liveTicket } from '../data/live';
import { deleteOrder, lsiLogout } from '../data/lsiOrder';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type TicketType = 'normal' | 'handicap';

export interface CartItem {
  key: string; // unique line key
  productId: string;
  name: string;
  detail?: string; // "Popcorn klein süß, Coca-Cola 0,75l"
  unitPrice: number;
  qty: number;
}

export interface Booking {
  showId: string;
  seats: string[];
  tickets: Record<TicketType, number>;
  items: CartItem[];
  reservedAt: number | null; // timer start (ms)
}

export interface User {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  plusMember: boolean;
  plusPoints: number;
}

export type Session = { kind: 'guest' } | { kind: 'user'; email: string } | null;

export type PaymentMethod = 'wero' | 'kreditkarte' | 'paypal';

export interface Order {
  id: string;
  bookingNumber: string;
  createdAt: number;
  showId: string;
  seats: string[];
  tickets: { type: TicketType; qty: number; unitPrice: number }[];
  items: CartItem[];
  total: number;
  payment: PaymentMethod;
  customer: { firstName: string; lastName: string; email: string; guest: boolean };
  /** Customer voucher redeemed in this booking (ticket discount in euro). */
  voucher?: { id: string; code: string; title: string; discount: number } | null;
  /** Loyalty points earned with this booking. */
  loyalty?: { tier: string; earned: number; pointsAfter: number } | null;
}

export interface Mail {
  id: string;
  orderId: string;
  to: string;
  subject: string;
  sentAt: number;
}

interface PersistedState {
  users: User[];
  session: Session;
  booking: Booking | null;
  orders: Order[];
  mails: Mail[];
}

export const RESERVATION_SECONDS = 15 * 60;

const STORAGE_KEY = 'kino-prototype-state-v1';

const demoUser: User = {
  email: 'demo@example.com',
  password: 'demo1234',
  firstName: 'Max',
  lastName: 'Mustermann',
  plusMember: true,
  plusPoints: 420,
};

function load(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as PersistedState;
  } catch {
    /* ignore */
  }
  return { users: [demoUser], session: null, booking: null, orders: [], mails: [] };
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

interface Store extends PersistedState {
  currentUser: User | null;
  // auth
  login: (email: string, password: string) => boolean;
  loginExternal: (u: { email: string; firstName: string; lastName: string }) => void;
  register: (u: Omit<User, 'plusMember' | 'plusPoints'>) => string | null;
  continueAsGuest: () => void;
  logout: () => void;
  // booking
  startBooking: (showId: string) => void;
  setSeats: (seats: string[]) => void;
  moveTicket: (to: TicketType, from: TicketType) => void;
  addItem: (item: Omit<CartItem, 'key' | 'qty'>) => void;
  changeItemQty: (key: string, delta: number) => void;
  cancelBooking: () => void;
  placeOrder: (o: Omit<Order, 'id' | 'bookingNumber' | 'createdAt'>) => Order;
  remainingSeconds: number | null;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(load);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const currentUser = useMemo(() => {
    const s = state.session;
    return s && s.kind === 'user' ? state.users.find((u) => u.email === s.email) ?? null : null;
  }, [state.session, state.users]);

  /** Customer authenticated by an external system (LSI Test server). */
  const loginExternal = useCallback((u: { email: string; firstName: string; lastName: string }) => {
    setState((s) => ({
      ...s,
      users: s.users.some((x) => x.email.toLowerCase() === u.email.toLowerCase())
        ? s.users
        : [...s.users, { ...u, password: '', plusMember: false, plusPoints: 0 }],
      session: { kind: 'user', email: u.email },
    }));
  }, []);

  const login = useCallback((email: string, password: string) => {
    const u = state.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase() && !!x.password && x.password === password);
    if (!u) return false;
    setState((s) => ({ ...s, session: { kind: 'user', email: u.email } }));
    return true;
  }, [state.users]);

  const register = useCallback((u: Omit<User, 'plusMember' | 'plusPoints'>) => {
    if (state.users.some((x) => x.email.toLowerCase() === u.email.toLowerCase())) return 'Diese E-Mail-Adresse ist bereits registriert.';
    setState((s) => ({ ...s, users: [...s.users, { ...u, plusMember: false, plusPoints: 0 }], session: { kind: 'user', email: u.email } }));
    return null;
  }, [state.users]);

  const continueAsGuest = useCallback(() => setState((s) => ({ ...s, session: { kind: 'guest' } })), []);
  const logout = useCallback(() => {
    if (LSI_TEST) lsiLogout();
    setState((s) => ({ ...s, session: null }));
  }, []);

  const startBooking = useCallback((showId: string) => {
    setState((s) => {
      if (s.booking && s.booking.showId === showId) return s;
      if (LSI_TEST) void deleteOrder();
      return { ...s, booking: { showId, seats: [], tickets: { normal: 0, handicap: 0 }, items: [], reservedAt: null } };
    });
  }, []);

  const setSeats = useCallback((seats: string[]) => {
    setState((s) => {
      if (!s.booking) return s;
      const prev = s.booking.tickets;
      let handicap = Math.min(prev.handicap, seats.length);
      const normal = seats.length - handicap;
      if (seats.length === 0) handicap = 0;
      return {
        ...s,
        booking: {
          ...s.booking,
          seats,
          tickets: { normal, handicap },
          reservedAt: seats.length === 0 ? null : s.booking.reservedAt ?? Date.now(),
        },
      };
    });
  }, []);

  const moveTicket = useCallback((to: TicketType, from: TicketType) => {
    setState((s) => {
      if (!s.booking || s.booking.tickets[from] <= 0) return s;
      const t = { ...s.booking.tickets };
      t[from] -= 1;
      t[to] += 1;
      return { ...s, booking: { ...s.booking, tickets: t } };
    });
  }, []);

  const addItem = useCallback((item: Omit<CartItem, 'key' | 'qty'>) => {
    setState((s) => {
      if (!s.booking) return s;
      const key = `${item.productId}|${item.detail ?? ''}|${item.unitPrice}`;
      const existing = s.booking.items.find((i) => i.key === key);
      const items = existing
        ? s.booking.items.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i))
        : [...s.booking.items, { ...item, key, qty: 1 }];
      return { ...s, booking: { ...s.booking, items } };
    });
  }, []);

  const changeItemQty = useCallback((key: string, delta: number) => {
    setState((s) => {
      if (!s.booking) return s;
      const items = s.booking.items
        .map((i) => (i.key === key ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0);
      return { ...s, booking: { ...s.booking, items } };
    });
  }, []);

  const cancelBooking = useCallback(() => {
    if (LSI_TEST) void deleteOrder(); // release the seats on the test server
    setState((s) => ({ ...s, booking: null }));
  }, []);

  const placeOrder = useCallback((o: Omit<Order, 'id' | 'bookingNumber' | 'createdAt'>) => {
    const id = Math.random().toString(36).slice(2, 10).toUpperCase();
    const bookingNumber = String(Math.floor(100000000 + Math.random() * 899999999));
    const order: Order = { ...o, id, bookingNumber, createdAt: Date.now() };
    const mail: Mail = {
      id: `m-${id}`,
      orderId: id,
      to: o.customer.email,
      subject: 'Deine Ticketbuchung – Buchungsbestätigung',
      sentAt: Date.now(),
    };
    setState((s) => ({
      ...s,
      booking: null,
      orders: [order, ...s.orders],
      mails: [mail, ...s.mails],
      users: s.users.map((u) =>
        s.session?.kind === 'user' && u.email === s.session.email && u.plusMember
          ? { ...u, plusPoints: u.plusPoints + Math.round(o.total * 10) }
          : u,
      ),
    }));
    return order;
  }, []);

  const remainingSeconds = useMemo(() => {
    const r = state.booking?.reservedAt;
    if (!r) return null;
    return Math.max(0, RESERVATION_SECONDS - Math.floor((now - r) / 1000));
  }, [state.booking?.reservedAt, now]);

  const value: Store = {
    ...state,
    currentUser,
    login,
    loginExternal,
    register,
    continueAsGuest,
    logout,
    startBooking,
    setSeats,
    moveTicket,
    addItem,
    changeItemQty,
    cancelBooking,
    placeOrder,
    remainingSeconds,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
}

// ---------------------------------------------------------------------------
// Pricing
// ---------------------------------------------------------------------------

export const euro = (n: number) => n.toFixed(2).replace('.', ',') + ' ' + LIVE_CURRENCY;

/**
 * Observed on the real site for a 2D Parkett seat: Normal 13,40 €, Handicap 11,90 €.
 * Loge / 3D / ULTIMATE surcharges are assumptions for the prototype.
 */
/** Price advantage per ticket for logged-in customers (prototype example of customer conditions). */
export const MEMBER_TICKET_DISCOUNT = 1;

export function ticketPrice(type: TicketType, opts: { loge: boolean; format: '2D' | '3D'; ultimate: boolean; member?: boolean; showId?: string }): number {
  if (LIVE && opts.showId) {
    const t = liveTicket(opts.showId, type);
    if (t) return Math.round((t.priceWithMandatoryExtraFees - (opts.member ? MEMBER_TICKET_DISCOUNT : 0)) * 100) / 100;
  }
  let p = type === 'normal' ? 13.4 : 11.9;
  if (opts.loge) p += 1.5;
  if (opts.format === '3D') p += 3;
  if (opts.ultimate) p += 2;
  if (opts.member) p -= MEMBER_TICKET_DISCOUNT;
  return Math.round(p * 100) / 100;
}

export const TICKET_LABEL: Record<TicketType, string> = { normal: 'Normal', handicap: 'Handicap' };
