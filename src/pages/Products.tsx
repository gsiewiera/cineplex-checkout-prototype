import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckoutLayout } from '../components/Layout';
import { ProductArt } from '../components/Art';
import {
  IconBag, IconChevronLeft, IconChevronRight, IconClose, IconList, IconMinusCircle, IconPlus, IconPlusCircle, IconSpinner, IconTicket,
} from '../components/Icons';
import { getCinema, getShowtime } from '../data/catalog';
import { categories, minPrice, products, type Product } from '../data/products';
import { TICKET_LABEL, euro, ticketPrice, useStore, type TicketType } from '../state/store';
import { useBookingGuard, useSeatInfo } from './guards';
import { findFnbOffer, type FnbOffer } from '../data/upsell';
import { ComboArt, UpsellModal } from '../components/Upsell';
import { LSI_TEST } from '../data/live';
import LsiProducts from './LsiProducts';

type Wizard =
  | { kind: 'menu'; product: Product; step: number; picks: { id: string; name: string; kind: string }[] }
  | { kind: 'size'; product: Product };

export default function Products() {
  const { cinemaId = '', showId = '' } = useParams();
  const navigate = useNavigate();
  const { booking, addItem } = useStore();
  const ok = useBookingGuard(showId);
  const [wizard, setWizard] = useState<Wizard | null>(null);
  const [offer, setOffer] = useState<FnbOffer | null>(null);
  const [activeCat, setActiveCat] = useState(categories[0].id);
  const refs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const onScroll = () => {
      let current = categories[0].id;
      for (const c of categories) {
        const el = refs.current[c.id];
        if (el && el.getBoundingClientRect().top < 160) current = c.id;
      }
      setActiveCat(current);
    };
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const show = getShowtime(showId);
  if (!ok || !show || !booking) return null;
  const cinema = getCinema(cinemaId || show.cinemaId);
  if (LSI_TEST) return <LsiProducts show={show} cinemaName={cinema.name} />;

  const open = (p: Product) => {
    window.scrollTo({ top: 0 });
    if (p.steps) setWizard({ kind: 'menu', product: p, step: 0, picks: [] });
    else if (p.variants) setWizard({ kind: 'size', product: p });
    else addItem({ productId: p.id, name: p.name, unitPrice: p.price!, detail: undefined });
  };

  const scrollTo = (id: string) => {
    const el = refs.current[id];
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 110, behavior: 'smooth' });
  };

  return (
    <CheckoutLayout cinemaName={cinema.name} onBack={() => (wizard ? setWizard(null) : navigate(`/checkout/${show.cinemaId}/${show.id}`))}>
      <h1 className="co-title">Snacks &amp; Getränke</h1>
      <div className="co-grid">
        <div>
          {wizard ? (
            <WizardView
              wizard={wizard}
              setWizard={setWizard}
              onDone={(item) => {
                addItem(item);
                setWizard(null);
              }}
            />
          ) : (
            <>
              <div className="cat-tabs">
                <div className="bar">
                  {categories.map((c) => (
                    <button key={c.id} className={activeCat === c.id ? 'on' : ''} onClick={() => scrollTo(c.id)}>{c.name}</button>
                  ))}
                </div>
              </div>
              {categories.map((c) => (
                <div key={c.id} ref={(el) => { refs.current[c.id] = el; }}>
                  <div className="cat-title">{c.name}</div>
                  {products.filter((p) => p.category === c.id).map((p) => (
                    <div className="prod" key={p.id}>
                      <div className="img"><ProductArt kind={p.kind} name={p.name} /></div>
                      <div>
                        <div className="name">{p.name} <IconList /></div>
                        <div className="price">{p.variants ? `ab ${euro(minPrice(p))}` : euro(p.price!)}</div>
                        {p.description && <div className="desc">{p.description}</div>}
                      </div>
                      <button className="add" onClick={() => open(p)} aria-label={`${p.name} hinzufügen`}><IconPlus size={14} /></button>
                    </div>
                  ))}
                </div>
              ))}
            </>
          )}
        </div>
        <CartPanel
          cta={booking.items.length ? 'Weiter' : 'Weiter ohne Snacks und Getränke'}
          onNext={() => {
            const o = findFnbOffer(booking.items);
            if (o) setOffer(o);
            else navigate(`/checkout/${show.cinemaId}/${show.id}/cart`);
          }}
        />
        {offer && (
          <UpsellModal
            art={<ComboArt focus={offer.art} />}
            badge="PERFEKTE KOMBI"
            title={offer.headline}
            accept={`Ja, ${offer.label} hinzufügen`}
            decline="Nein danke, weiter zur Bestellung"
            onAccept={() => { addItem(offer.item); setOffer(null); navigate(`/checkout/${show.cinemaId}/${show.id}/cart`); }}
            onDecline={() => { setOffer(null); navigate(`/checkout/${show.cinemaId}/${show.id}/cart`); }}
          >
            <p className="upsell-text">{offer.text}</p>
            <div className="upsell-product">
              <span>{offer.label}</span>
              <b>{euro(offer.item.unitPrice)}</b>
            </div>
          </UpsellModal>
        )}
      </div>
    </CheckoutLayout>
  );
}

function WizardView({ wizard, setWizard, onDone }: {
  wizard: Wizard;
  setWizard: (w: Wizard | null) => void;
  onDone: (item: { productId: string; name: string; unitPrice: number; detail?: string }) => void;
}) {
  const p = wizard.product;
  if (wizard.kind === 'size') {
    return (
      <>
        <div className="wizard-head">
          <button onClick={() => setWizard(null)} aria-label="Zurück"><IconChevronLeft /></button>
          <div><div className="s">Schritt 1 von 1</div><div className="t">Auswahl Größe</div><div className="m">{p.name}</div></div>
          <button onClick={() => setWizard(null)} aria-label="Schließen"><IconClose /></button>
        </div>
        {p.variants!.map((v) => (
          <div className="prod" key={v.id}>
            <div className="img"><ProductArt kind={p.kind} name={p.name} /></div>
            <div>
              <div className="name">{p.name} <IconList /></div>
              <div className="price">{euro(v.price)}</div>
              <div className="desc">{v.label}</div>
            </div>
            <button className="add" onClick={() => onDone({ productId: `${p.id}-${v.id}`, name: p.name, unitPrice: v.price, detail: v.label })} aria-label="hinzufügen">
              <IconPlus size={14} />
            </button>
          </div>
        ))}
      </>
    );
  }

  const steps = p.steps!;
  const totalSteps = steps.length + 1;
  const isOverview = wizard.step >= steps.length;
  const back = () => {
    if (wizard.step === 0) setWizard(null);
    else setWizard({ ...wizard, step: wizard.step - 1, picks: wizard.picks.slice(0, wizard.step - 1) });
  };

  return (
    <>
      <div className="wizard-head">
        <button onClick={back} aria-label="Zurück"><IconChevronLeft /></button>
        <div>
          <div className="s">Schritt {wizard.step + 1} von {totalSteps}</div>
          <div className="t">{isOverview ? 'Übersicht' : steps[wizard.step].title}</div>
          <div className="m">{p.name} {euro(p.price!)}</div>
        </div>
        <button onClick={() => setWizard(null)} aria-label="Schließen"><IconClose /></button>
      </div>
      {isOverview ? (
        <>
          {wizard.picks.map((pk, i) => (
            <div className="prod small" key={i}>
              <div className="img"><ProductArt kind={pk.kind as never} name={pk.name} /></div>
              <div className="name">{pk.name}</div>
            </div>
          ))}
          <div className="wizard-actions">
            <button
              className="btn-outline"
              onClick={() => onDone({ productId: p.id, name: p.name, unitPrice: p.price!, detail: wizard.picks.map((x) => x.name).join(', ') })}
            >
              Hinzufügen <IconChevronRight size={14} />
            </button>
          </div>
        </>
      ) : (
        steps[wizard.step].options.map((o) => (
          <div className="prod clickable" key={o.id} onClick={() => setWizard({ ...wizard, step: wizard.step + 1, picks: [...wizard.picks, o] })}>
            <div className="img"><ProductArt kind={o.kind} name={o.name} /></div>
            <div className="name">{o.name} <IconList /></div>
          </div>
        ))
      )}
    </>
  );
}

export function CartPanel({ cta, onNext, editable = true }: { cta: string; onNext: () => void; editable?: boolean }) {
  const { booking, changeItemQty } = useStore();
  const [busy, setBusy] = useState(false);
  const info = useSeatInfo();
  if (!booking || !info) return null;
  return (
    <aside className="panel">
      <h2><IconTicket /> Deine Tickets</h2>
      {(['normal', 'handicap'] as TicketType[]).filter((t) => booking.tickets[t] > 0).map((t) => (
        <div className="line" key={t}>
          <span className="q">{booking.tickets[t]}x</span>
          <span className="nm">{TICKET_LABEL[t]}</span>
          <span className="pr">{euro(ticketPrice(t, info.priceOpts) * booking.tickets[t])}</span>
        </div>
      ))}
      <h2 className="second"><IconBag /> Deine Snacks &amp; Getränke</h2>
      {booking.items.map((i) => (
        <div className="line" key={i.key}>
          <span className="q">{i.qty}x</span>
          <span className="nm">{i.name}</span>
          <span className="pr">{euro(i.unitPrice * i.qty)}</span>
          {i.detail && <span className="detail">{i.detail}</span>}
          {editable && (
            <span className="stepper">
              <button onClick={() => changeItemQty(i.key, -1)} aria-label="weniger"><IconMinusCircle /></button>
              <span className="n">{i.qty}</span>
              <button onClick={() => changeItemQty(i.key, 1)} aria-label="mehr"><IconPlusCircle /></button>
            </span>
          )}
        </div>
      ))}
      <div className="spacer" />
      <button
        className="btn-primary"
        onClick={() => {
          setBusy(true);
          setTimeout(() => { setBusy(false); onNext(); }, 600);
        }}
      >
        {cta} {busy ? <IconSpinner size={14} /> : <IconChevronRight size={14} />}
      </button>
    </aside>
  );
}
