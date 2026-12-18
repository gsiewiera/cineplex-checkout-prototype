// "LSI Test" mode: the F&B menu and the basket come from the LSI test server.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckoutLayout, Toast } from '../components/Layout';
import { ProductArt } from '../components/Art';
import { IconBag, IconChevronRight, IconMinusCircle, IconPlus, IconPlusCircle, IconSpinner, IconTicket } from '../components/Icons';
import type { Showtime } from '../data/catalog';
import type { ProductKind } from '../data/products';
import { addFb, changeFbQty, fetchFbMenu, useLsiOrder, type LsiArticle, type LsiFbMenu } from '../data/lsiOrder';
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
  const [toast, setToast] = useState<string | null>(null);
  const [pick, setPick] = useState<LsiArticle | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  useEffect(() => {
    fetchFbMenu(show.cinemaId).then(setMenu).catch((e) => setError(String(e.message ?? e)));
  }, [show.cinemaId]);

  const add = (a: LsiArticle, choice?: { subArticleIds: string[]; modifierItemIds: string[] }) => {
    setAdding(a.id);
    addFb(show.cinemaId, a.id, choice)
      .then(() => setToast(`${a.name} wurde hinzugefügt.`))
      .catch((e: Error) => setToast(`Testserver: ${e.message}`))
      .finally(() => setAdding(null));
  };
  const onPlus = (a: LsiArticle) => {
    const needsChoice = (a.modifierList ?? []).some((m) => m.itemList?.length) || (a.subArticleList?.length ?? 0) > 0;
    if (needsChoice) setPick(a);
    else add(a);
  };

  // groups in server order; subgroups are labelled "Parent · Child"; articles without a known group at the end
  const groups = menu ? (() => {
    const byId = new Map(menu.groupList.map((g) => [g.id, g]));
    const label = (id: string) => {
      const g = byId.get(id);
      const parent = g?.parentGroupId ? byId.get(g.parentGroupId) : undefined;
      return parent ? `${parent.name} · ${g!.name}` : g?.name ?? 'Weitere';
    };
    const ids = [...menu.groupList.map((g) => g.id), ...new Set(menu.articleList.map((a) => a.groupId).filter((id) => !byId.has(id)))];
    return [...new Set(ids)]
      .map((id) => ({ id, name: label(id), list: menu.articleList.filter((a) => a.groupId === id && !a.isLocked) }))
      .filter((g) => g.list.length);
  })() : [];

  return (
    <CheckoutLayout cinemaName={cinemaName} onBack={() => navigate(`/checkout/${show.cinemaId}/${show.id}`)}>
      {toast && <Toast text={toast} onClose={() => setToast(null)} />}
      {pick && <ChoiceDialog article={pick} onCancel={() => setPick(null)} onAdd={(c) => { const a = pick; setPick(null); add(a, c); }} />}
      <h1 className="co-title">Snacks &amp; Getränke</h1>
      <div className="co-grid">
        <div>
          {error && <p className="lsi-error">Menü konnte nicht geladen werden: {error}</p>}
          {!menu && !error && <p style={{ padding: 20 }}><IconSpinner size={14} /> Menü wird vom LSI-Testserver geladen …</p>}
          {menu && groups.length === 0 && <p style={{ padding: 20 }}>Für dieses Kino sind auf dem Testserver keine Snacks &amp; Getränke angelegt.</p>}
          {groups.map((g) => (
            <div key={g.id}>
              <div className="cat-title">{g.name}</div>
              {g.list.map((a) => (
                <div className="prod" key={a.id}>
                  <div className="img">
                    {a.graphics?.[0] ? <img src={a.graphics[0]} alt="" style={{ maxWidth: '100%', maxHeight: '100%' }} /> : <ProductArt kind={guessKind(a.name)} name={a.name} />}
                  </div>
                  <div>
                    <div className="name">{a.name}</div>
                    <div className="price">{a.subArticleList?.length && a.comboMinPrice ? `ab ${euro(a.comboMinPrice)}` : euro(a.price)}</div>
                    {a.description && <div className="desc">{a.description}</div>}
                  </div>
                  <button className="add" disabled={!!adding} onClick={() => onPlus(a)} aria-label={`${a.name} hinzufügen`}>
                    {adding === a.id ? <IconSpinner size={14} /> : <IconPlus size={14} />}
                  </button>
                </div>
              ))}
            </div>
          ))}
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

/** Picks combo parts and modifiers (e.g. size, flavour) for an article before it is added. */
function ChoiceDialog({ article, onCancel, onAdd }: { article: LsiArticle; onCancel: () => void; onAdd: (c: { subArticleIds: string[]; modifierItemIds: string[] }) => void }) {
  const mods = (article.modifierList ?? []).filter((m) => m.itemList?.length);
  const [sel, setSel] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(mods.map((m) => [m.id, m.isRequired || (m.multiChoiceMin ?? 0) > 0 ? [m.itemList[0].id] : []])),
  );
  const toggle = (m: (typeof mods)[number], id: string) => {
    setSel((s) => {
      const cur = s[m.id] ?? [];
      if (!m.multiChoice) return { ...s, [m.id]: cur[0] === id && !m.isRequired ? [] : [id] };
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      return { ...s, [m.id]: m.multiChoiceMax ? next.slice(-m.multiChoiceMax) : next };
    });
  };
  const ok = mods.every((m) => (sel[m.id]?.length ?? 0) >= Math.max(m.isRequired ? 1 : 0, m.multiChoiceMin ?? 0));
  return (
    <div className="recalc-backdrop" role="dialog" aria-modal="true">
      <div className="recalc fb-choice">
        <h2>{article.name}</h2>
        {!!article.subArticleList?.length && <p>Enthält: {article.subArticleList.map((x) => x.name).join(', ')}</p>}
        {mods.map((m) => (
          <div key={m.id} className="fb-mod">
            <b>{m.name}{m.isRequired ? ' *' : ''}</b>
            {m.itemList.map((i) => (
              <label key={i.id}>
                <input type={m.multiChoice ? 'checkbox' : 'radio'} name={m.id} checked={sel[m.id]?.includes(i.id) ?? false} onChange={() => toggle(m, i.id)} />
                <span>{i.name}</span>
                {!!i.price && <span className="p">+{euro(i.price)}</span>}
              </label>
            ))}
          </div>
        ))}
        <button className="btn-primary" disabled={!ok} onClick={() => onAdd({ subArticleIds: (article.subArticleList ?? []).map((x) => x.id), modifierItemIds: Object.values(sel).flat() })}>
          Hinzufügen
        </button>
        <button className="btn-outline" style={{ width: '100%', marginTop: 10 }} onClick={onCancel}>Abbrechen</button>
      </div>
    </div>
  );
}
