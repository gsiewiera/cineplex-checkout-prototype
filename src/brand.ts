/**
 * Public demo build (VITE_PUBLIC_DEMO=1, used for the hosted GitHub Pages copy):
 * neutral brand name, permanent "prototype" banner, only the test card is accepted.
 * The local build stays 1:1 with the original.
 */
export const PUBLIC_DEMO = import.meta.env.VITE_PUBLIC_DEMO === '1';
export const BRAND = PUBLIC_DEMO ? 'Kino Demo' : 'Cineplex';
export const TEST_CARD = '4111111111111111';
