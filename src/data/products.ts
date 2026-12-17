// Snacks & Getränke – assortment and prices as shown for Cineplex Alsdorf on 2026-12-17.

export type ProductKind = 'popcorn' | 'nachos' | 'drink' | 'dip' | 'beer' | 'wine' | 'icecream' | 'menu';

export interface Variant {
  id: string;
  label: string; // klein / normal / groß / 0,5l ...
  price: number;
}

/** A step of a menu configurator ("Schritt 1 von 3 – Auswahl Popcorn klein"). */
export interface MenuStep {
  title: string;
  options: { id: string; name: string; kind: ProductKind }[];
}

export interface Product {
  id: string;
  name: string;
  category: CategoryId;
  kind: ProductKind;
  price?: number; // fixed price
  variants?: Variant[]; // "ab x,xx €" products
  description?: string;
  steps?: MenuStep[]; // menus
}

export type CategoryId = 'menus' | 'popcorn-nachos' | 'getraenke' | 'bier' | 'wein' | 'eis';

export const categories: { id: CategoryId; name: string }[] = [
  { id: 'menus', name: 'Menüs' },
  { id: 'popcorn-nachos', name: 'Popcorn + Nachos' },
  { id: 'getraenke', name: 'Getränke' },
  { id: 'bier', name: 'Bier' },
  { id: 'wein', name: 'Wein/Sekt' },
  { id: 'eis', name: 'Eis' },
];

const softDrinks = ['Coca-Cola', 'Coca-Cola zero', 'Fanta', 'Sprite zero', 'Fuze Tea Zitrone', 'Sprudelwasser'];

const popcornStep = (size: string): MenuStep => ({
  title: `Auswahl Popcorn ${size}`,
  options: [
    { id: `popcorn-${size}-suess`, name: `Popcorn ${size} süß`, kind: 'popcorn' },
    { id: `popcorn-${size}-salzig`, name: `Popcorn ${size} salzig`, kind: 'popcorn' },
  ],
});

const nachosStep = (size: string): MenuStep => ({
  title: `Auswahl Nachos ${size}`,
  options: [
    { id: `nachos-${size}-kaese`, name: `Nachos ${size} mit Käse-Dip`, kind: 'nachos' },
    { id: `nachos-${size}-salsa`, name: `Nachos ${size} mit Salsa-Dip spicy`, kind: 'nachos' },
    { id: `nachos-${size}-sour`, name: `Nachos ${size} mit Sour-Cream-Dip`, kind: 'nachos' },
  ],
});

const drinkStep = (size: string): MenuStep => ({
  title: `Auswahl Getränk ${size}`,
  options: softDrinks.map((d) => ({ id: `${d}-${size}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: `${d} ${size}`, kind: 'drink' as const })),
});

const menu = (id: string, name: string, price: number, description: string, steps: MenuStep[]): Product => ({
  id, name, price, description, steps, category: 'menus', kind: 'menu',
});

export const products: Product[] = [
  menu('sparmenue-popcorn', 'Sparmenü Popcorn', 9.3, 'Popcorn klein, Getränk 0,75l', [popcornStep('klein'), drinkStep('0,75l')]),
  menu('sparmenue-popcorn-upgrade', 'Sparmenü Popcorn Upgrade', 10.5, 'Popcorn normal, Getränk 0,75l', [popcornStep('normal'), drinkStep('0,75l')]),
  menu('sparmenue-nachos', 'Sparmenü Nachos', 10.9, 'Nachos klein, Getränk 0,75l', [nachosStep('klein'), drinkStep('0,75l')]),
  menu('sparmenue-nachos-upgrade', 'Sparmenü Nachos Upgrade', 13.4, 'Nachos groß, Getränk 0,75l', [nachosStep('groß'), drinkStep('0,75l')]),
  menu('partner-popcorn', 'Partner Menü Popcorn', 15.9, 'Popcorn groß, Getränk 0,5l, Getränk 0,5l', [popcornStep('groß'), drinkStep('0,5l'), drinkStep('0,5l')]),
  menu('partner-popcorn-upgrade', 'Partner Menü Popcorn Upgrade', 17.4, 'Popcorn groß, Getränk 0,75l, Getränk 0,75l', [popcornStep('groß'), drinkStep('0,75l'), drinkStep('0,75l')]),
  menu('partner-nacho', 'Partner Menü Nacho', 16.9, 'Nachos groß, Getränk 0,5l, Getränk 0,5l', [nachosStep('groß'), drinkStep('0,5l'), drinkStep('0,5l')]),
  menu('partner-nacho-upgrade', 'Partner Menü Nacho Upgrade', 18.4, 'Nachos groß, Getränk 0,75l, Getränk 0,75l', [nachosStep('groß'), drinkStep('0,75l'), drinkStep('0,75l')]),
  menu('blockbuster', 'Blockbuster Menü', 21.9, 'Popcorn klein, Nachos groß, Getränk 0,75l, Getränk 0,75l', [popcornStep('klein'), nachosStep('groß'), drinkStep('0,75l'), drinkStep('0,75l')]),
  menu('blockbuster-upgrade', 'Blockbuster Menü Upgrade', 23.1, 'Popcorn normal, Nachos groß, Getränk 0,75l, Getränk 0,75l', [popcornStep('normal'), nachosStep('groß'), drinkStep('0,75l'), drinkStep('0,75l')]),

  { id: 'popcorn-suess', name: 'Popcorn süß', category: 'popcorn-nachos', kind: 'popcorn', variants: [
    { id: 'klein', label: 'klein', price: 4.7 }, { id: 'normal', label: 'normal', price: 6.2 }, { id: 'gross', label: 'groß', price: 7.9 }] },
  { id: 'popcorn-salzig', name: 'Popcorn salzig', category: 'popcorn-nachos', kind: 'popcorn', variants: [
    { id: 'klein', label: 'klein', price: 4.7 }, { id: 'normal', label: 'normal', price: 6.2 }, { id: 'gross', label: 'groß', price: 7.9 }] },
  { id: 'nachos-klein', name: 'Nachos klein mit 1 Dip', category: 'popcorn-nachos', kind: 'nachos', price: 6.7, description: 'Nachos, Dip' },
  { id: 'nachos-gross', name: 'Nachos groß mit 2 Dips', category: 'popcorn-nachos', kind: 'nachos', price: 9.9, description: 'Nachos, Dip, Dip' },
  { id: 'dip-kaese', name: 'Käse-Dip', category: 'popcorn-nachos', kind: 'dip', price: 1.8 },
  { id: 'dip-salsa', name: 'Salsa-Dip spicy', category: 'popcorn-nachos', kind: 'dip', price: 1.8 },
  { id: 'dip-sour', name: 'Sour-Cream-Dip', category: 'popcorn-nachos', kind: 'dip', price: 1.8 },

  ...['Sprite zero', 'Coca-Cola', 'Coca-Cola zero', 'Fanta', 'Fuze Tea Zitrone', 'Sprudelwasser'].map<Product>((n) => ({
    id: n.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: n, category: 'getraenke', kind: 'drink',
    variants: [{ id: '05', label: '0,5l', price: 3.2 }, { id: '075', label: '0,75l', price: 4.3 }, { id: '1', label: '1,0l', price: 5.1 }],
  })),
  { id: 'vio-still', name: 'Ausschank ViO Still', category: 'getraenke', kind: 'drink', variants: [
    { id: '05', label: '0,5l', price: 4.5 }, { id: '075', label: '0,75l', price: 5.3 }] },
  { id: 'vio-schorle', name: 'ViO Schorle Apfel 0,25l MW', category: 'getraenke', kind: 'drink', price: 3.3 },

  { id: 'pils-033', name: 'Warsteiner Pils 0,33l', category: 'bier', kind: 'beer', price: 3.7 },
  { id: 'pils-05', name: 'Warsteiner Pils 0,5l', category: 'bier', kind: 'beer', price: 5.2 },
  { id: 'alkfrei-033', name: 'Warsteiner Alkoholfrei 0,33l', category: 'bier', kind: 'beer', price: 3.7 },
  { id: 'radler', name: 'Warst. Radler Zitrone', category: 'bier', kind: 'beer', price: 3.7 },
  { id: 'radler-af', name: 'Warst. Radler Alk.-frei', category: 'bier', kind: 'beer', price: 3.7 },
  { id: 'oberbraeu', name: 'Oberbräu Hell 0,5l', category: 'bier', kind: 'beer', price: 5.2 },

  { id: 'frizzante', name: 'Scavi & Ray Frizzante 0,2l', category: 'wein', kind: 'wine', price: 4.9 },
  { id: 'aperol', name: 'Aperol 0,2l Flasche', category: 'wein', kind: 'wine', price: 6.5 },

  ...[
    ['Eisfreunde - Straciatella', 3.9], ['Eisfreunde - Bananasplit', 3.9], ['Eisfreunde - Schokolade', 3.9],
    ['Eisfreunde - Streuselbrötchen Eis', 3.9], ['Eisfreunde - Erdbeersorbet', 3.9], ['Magnum Classic', 3.7],
    ['Magnum Mandel', 3.7], ['Magnum Utopia Double Cherry', 3.7], ['Magnum Utopia Double Hazelnut', 3.7],
    ["Ben & Jerry's Cookie Dough 100ml", 4.3], ["Ben & Jerry's Choc Fudge Brownie 100ml", 4.3], ['Eiskonfekt', 3.7],
    ['PushUp mit Haribo', 2.7], ['Calippo Cola', 2.7], ['Calippo Lime Lemon', 2.7],
  ].map<Product>(([n, p]) => ({
    id: String(n).toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: String(n), category: 'eis', kind: 'icecream', price: Number(p),
  })),
];

export const minPrice = (p: Product) => p.price ?? Math.min(...(p.variants ?? []).map((v) => v.price));
