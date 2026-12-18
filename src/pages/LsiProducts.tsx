// "LSI Test" mode: the F&B menu and the basket come from the LSI test server.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckoutLayout } from '../components/Layout';
import { ProductArt } from '../components/Art';
import { IconBag, IconChevronRight, IconMinusCircle, IconPlus, IconPlusCircle, IconSpinner, IconTicket } from '../components/Icons';
import type { Showtime } from '../data/catalog';
import type { ProductKind } from '../data/products';
import { addFb, changeFbQty, fetchFbMenu, useLsiOrder, type LsiFbMenu } from '../data/lsiOrder';
import { euro } from '../state/store';

/** Guesses a placeholder picture for articles without graphics. */
export function guessKind(name: string): ProductKind {
  const n = name.toLowerCase();
  if (/nacho/.test(n)) return 'nachos';
  if (/beer|bier|piwo/.test(n)) return 'beer';
  if (/wine|wein|wino/.test(n)) return 'wine';
  if (/ice|eis|lody/.test(n)) return 'icecream';
  if (/combo|menu|zestaw/.test(n)) return 'menu';
  if (/cola|drink|water|wasser|juice|sprite|fanta|bev|napój/.test(n)) return 'drink';
  return 'popcorn';
}

export default function LsiProducts({ show, cinemaName }: { show: Showtime; cinemaName: string }) {
  const navigate = useNavigate();
  const [menu, setMenu] = useState<LsiFbMenu | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    fetchFbMenu(show.cinemaId).then(setMenu).catch((e) => setError(String(e.message ?? e)));
  }, [show.cinemaId]);

  return (
    <CheckoutLayout cinemaName={cinemaName} onBack={() => navigate(`/checkout/${show.cinemaId}/${show.id}`)}>
      <h1 className="co-title">Snacks &amp; Getränke</h1>
      <div className="co-grid">
        <div>
          {error && <p className="lsi-error">Menü konnte nicht geladen werden: {error}</p>}
          {!menu && !error && <p style={{ padding: 20 }}><IconSpinner size={14} /> Menü wird vom LSI-Testserver geladen …</p>}
          {menu && menu.groupList.map((g) => {
            const list = menu.articleList.filter((a) => a.groupId === g.id);
            if (!list.length) return null;
            return (
              <div key={g.id}>
                <div className="cat-title">{g.name}</div>
                {list.map((a) => (
                  <div className="prod" key={a.id}>
                    <div className="img">
                      {a.graphics?.[0] ? <img src={a.graphics[0]} alt="" style={{ maxWidth: '100%', maxHeight: '100%' }} /> : <ProductArt kind={guessKind(a.name)} name={a.name} />}
                    </div>
                    <div>
                      <div className="name">{a.name}</div>
                      <div className="price">{euro(a.price)}</div>
                      {a.description && <div className="desc">{a.description}</div>}
                    </div>
                    <button className="add" onClick={() => addFb(show.cinemaId, a.id).catch(() => {})} aria-label={`${a.name} hinzufügen`}><IconPlus size={14} /></button>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        <LsiCartPanel
          cinemaId={show.cinemaId}
          cta="Weiter"
          onNext={() => navigate(`/checkout/${show.cinemaId}/${show.id}/cart`)}
        />
      </div>
    </CheckoutLayout>
  );
}

export function LsiCartPanel({ cinemaId, cta, onNext }: { cinemaId: string; cta: string; onNext: () => void }) {
  const { order, busy, error } = useLsiOrder();
  return (
    <aside className="panel">
      <h2><IconTicket /> Deine Tickets</h2>
      {order?.screeningItems.map((s) => (
        <div className="line" key={s.id}>
          <span className="q">1x</span>
          <span className="nm">{s.name ?? 'Ticket'}{s.row ? ` (Reihe ${s.row}, Platz ${s.seat})` : ''}</span>
          <span className="pr">{euro(s.price)}</span>
        </div>
      ))}
      <h2 className="second"><IconBag /> Deine Snacks &amp; Getränke</h2>
      {order?.fbItems?.map((i) => (
        <div className="line" key={i.id}>
          <span className="q">{i.quantity}x</span>
          <span className="nm">{i.name}</span>
          <span className="pr">{euro(i.price * i.quantity)}</span>
          <span className="stepper">
            <button onClick={() => changeFbQty(cinemaId, i.id, i.quantity - 1).catch(() => {})} aria-label="weniger"><IconMinusCircle /></button>
            <span className="n">{i.quantity}</span>
            <button onClick={() => changeFbQty(cinemaId, i.id, i.quantity + 1).catch(() => {})} aria-label="mehr"><IconPlusCircle /></button>
          </span>
        </div>
      ))}
      {order?.defaultExtraFees?.map((f, n) => (
        <div className="line" key={`fee${n}`}>
          <span className="q" />
          <span className="nm">{f.defaultExtraFeeName}</span>
          <span className="pr">{euro(f.defaultExtraFeePrice)}</span>
        </div>
      ))}
      {order && <div className="line lsi-total"><span className="q" /><span className="nm"><b>Zu zahlen (Server)</b></span><span className="pr"><b>{euro(order.valueToPay)}</b></span></div>}
      {error && <div className="lsi-error">{error}</div>}
      <div className="spacer" />
      <button className="btn-primary" disabled={busy} onClick={onNext}>
        {cta} {busy ? <IconSpinner size={14} /> : <IconChevronRight size={14} />}
      </button>
    </aside>
  );
}
