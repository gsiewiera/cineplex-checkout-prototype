# Kino-Checkout – Prototyp

Private, clickable prototype of the online ticket purchase flow modelled 1:1 on the
cineplex.de booking path (as observed on 17.12.2026, guest checkout, Cineplex Alsdorf).
All data is static demo data, no real bookings or payments happen. Not for public deployment.

## Start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

Demo account: `demo@example.com` / `demo1234` (PLUS member). New accounts can be registered in the app.
State (session, booking, orders, "sent" e-mails) lives in `localStorage` – clear it to reset.

## Flow

| # | Route | Screen (original name) |
|---|-------|------------------------|
| 1 | `/:city/programm` | Programme: city drawer "Deine Stadt finden", cinema chips, showtime tiles |
| 2 | `/checkout/:cinema/:show` | Saalplan: date and time strip, "Leinwand", Loge/Parkett seats, zoom, legend, "Deine Tickets" |
| 3 | `/auth` | Anmelden: e-mail + password, Google/Apple (disabled), "Als Gast fortfahren" – opened on the **first seat click** like the original |
| 4 | `/checkout/:cinema/:show/products` | Snacks & Getränke: category tabs, menu configurator "Schritt x von n", size picker |
| 5 | `/checkout/:cinema/:show/cart` | Bestellübersicht: guest data or logged-in user, voucher, PLUS banner, Wero / Kreditkarte / PayPal, AGB |
| 6 | `/checkout/:cinema/:show/payment` | Simulated payment provider page |
| 7 | `/my-account?order=…` | Redirect target after payment (Mein Konto) with the booking and QR code |
| 8 | `/mail/:orderId` | Rendered booking-confirmation e-mail |

## Business rules reproduced

- 15:00 reservation timer in the red header, started by the first seat; on expiry the booking is cancelled.
- "Es dürfen keine Einzelplatz-Lücken entstehen" – a selection that leaves a single free seat is rejected with a toast.
- After the first seat, only neighbouring seats in the same row stay active, the rest are dimmed.
- Seat numbers run right-to-left (seat 1 is on the right).
- Ticket types: all seats start as "Normal"; "Handicap" +/- moves tickets between types.
- "Weiter ohne Snacks und Getränke" becomes "Weiter" once something is in the cart.
- "Kostenpflichtig bestellen" is enabled only with complete guest data, a payment method (valid card data for Kreditkarte) and accepted AGB.
- X in the header cancels the booking and returns to the programme.

## Assumptions (not observable on the live site)

- Prices: Normal 13,40 € / Handicap 11,90 € observed for 2D Parkett. Loge +1,50 €, 3D +3,00 €, ULTIMATE +2,00 € are assumptions.
- Drink sizes 0,75 l / 1,0 l prices are assumptions (only "ab 3,20 €" was visible).
- Payment provider pages, the confirmation e-mail and the My Account layout are modelled, not copied (no real purchase was made).
- Proxima Nova (the original font) is licensed; the prototype falls back to Figtree.
- Posters and product images are generated placeholders.

## Structure

```
src/
  data/       catalog (cities, cinemas, films, showtimes), seat plans + rules, F&B assortment
  state/      store (session, booking, orders, mails) persisted to localStorage, pricing
  components/ layout (site header, checkout header/footer, toast), icons, generated artwork
  pages/      Programm, SeatSelection, Auth, Products, Cart, Payment, Account (+ MailPreview)
```

## Przebieg zalogowanego użytkownika (zbadany 17.12.2026)

- Podsumowanie (Bestellübersicht): zamiast „Gast” jest „Eingeloggt als: <e-mail>”, brak formularza gościa.
- Nad zgodą AGB dochodzi opcjonalny checkbox newslettera („Ich interessiere mich für das Programm …”). Do zamówienia wystarczą metoda płatności i AGB.
- Baner PLUS: konto bez PLUS widzi ten sam tekst co gość; członek PLUS (konto demo) widzi punkty.
- My Account odwzorowuje stronę MEIN CINEPLEX: karta powitalna (Hallo <login>!), „Deine nächste Vorstellung”, menu Buchungshistorie / Newsletter / Accountinformationen, przycisk AUSLOGGEN, karta PLUS, Merkliste.
- Stan błędu „Die Anmeldung ist fehlgeschlagen.” (konflikt starej sesji gościa z logowaniem): podgląd przez `?anmeldefehler` w adresie planu sali.

## Publiczna wersja demo (GitHub Pages)

Gałąź `gh-pages` zawiera build z `VITE_PUBLIC_DEMO=1`: neutralna nazwa „Kino Demo” zamiast marki, stały pasek „PROTOTYP LSI”, `noindex` i robots.txt, a karta przyjmuje tylko numer testowy 4111 1111 1111 1111. Lokalny build (`npm run dev`) pozostaje 1:1.

Przebudowanie:
```
VITE_PUBLIC_DEMO=1 VITE_BASE=/cineplex-checkout-prototype/ npx vite build --outDir /tmp/pages-dist --emptyOutDir
cp /tmp/pages-dist/index.html /tmp/pages-dist/404.html && touch /tmp/pages-dist/.nojekyll
```

## Upsell (dodatek prototypu, nie ma go na cineplex.de)

- **Miejsca:** po „Weiter” na planie sali, jeśli wybrane miejsca są w Parkett, a w Loge jest wolny blok tylu miejsc obok siebie (bez łamania reguły pojedynczych luk), pojawia się pop-up „Gönn dir die Loge!” z ilustracją, miniplanem sali (obecne vs proponowane) i dopłatą +1,50 €/miejsce. „Ja” podmienia miejsca, „Nein” zostawia; w obu przypadkach przejście do Snacks. Logika: `src/data/upsell.ts` (`findSeatUpgrade`).
- **F&B:** po „Weiter” na Snacks: popcorn/nachos bez napoju → Coca-Cola 0,5l; napój bez przekąski → Popcorn süß normal. „Ja” dodaje produkt do koszyka; w obu przypadkach przejście do Bestellübersicht (`findFnbOffer`).
- Ilustracje są własne (SVG w `src/components/Upsell.tsx`).

## Gutscheine und Bonusprogramm (zalogowany klient)

Po zalogowaniu koszyk od razu pobiera z konta klienta jego vouchery oraz poziom i punkty w programie lojalnościowym
(`src/data/customer.ts`: `fetchCustomerWallet()` i `redeemVoucher()`; w prototypie symulowane API na localStorage,
do podmiany na wywołania HTTP systemu LSI). Klient ma 2 vouchery, wybiera jeden, ceny biletów spadają o 50 %
i bilety są oznaczone jako objęte voucherem. Baner pokazuje status (Bronze/Silber/Gold) i punkty za ten zakup.
Użyty voucher znika z konta; na stronie My Account jest przycisk „Prototyp: Gutscheine zurücksetzen”.

## Logowanie przy wyborze seansu i przeliczenie warunków

Kliknięcie seansu w programie od razu proponuje logowanie (z opcją „Als Gast fortfahren”). W koszyku gościa nad danymi
jest box „Du hast ein Kundenkonto? Anmelden”. Po zalogowaniu z koszyka pojawia się okno „Du bist angemeldet” z przeliczeniem:
nowa suma (przykładowy Kundenpreis −1,00 € za bilet, `MEMBER_TICKET_DISCOUNT`), dostępne vouchery i punkty PLUS.

## Tryb testowy: dane Helios (tylko odczyt)

Na żółtym pasku jest przełącznik „Daten: Demo / Helios live (nur Lesen)” (lokalnie: `?daten=helios` / `?daten=demo`).
W trybie Helios program (kina w Białymstoku, filmy, seanse na 7 dni), układy sal i zajętość miejsc
(odświeżana co 30 s) przychodzą z publicznych GET-ów restapi.helios.pl (`src/data/live.ts`). Nic nie jest wysyłane do Helios.
Ceny, bar, vouchery i płatność zostają symulowane. Stan sprzed tej zmiany: gałąź `demo-before-helios`.

## Tryb „LSI Test (live)” – serwer testowy LSI (Positive Cinema API)

Trzeci przycisk na żółtym pasku (lokalnie `?daten=lsitest`). Działa tylko z sieci LSI (biuro/VPN), bo
serwer `bluecinemastesttrunkapi.dpocinema2.lsisoftware.pl` nie jest dostępny z internetu.

- Program, sale, zajętość i ceny z serwera testowego (pierwsze 6 kin, 7 dni).
- Koszyk jest prawdziwy: wybór miejsc = `POST order` + `PATCH screeningitem` (miejsca blokowane na serwerze, 30 min).
- Bar = menu z `GET /cinema/{id}/fb`, pozycje dodawane do zamówienia na serwerze.
- Logowanie = `POST /user/login` (token tylko w tej karcie), vouchery i karta z `GET /user/accountItems`,
  voucher = `PUT order/{id}/voucher`; suma, opłaty i punkty liczy serwer.
- Płatność dalej udawana: żadne wywołanie płatności nie jest wykonywane; po „Zahlung bestätigen”,
  „Neue Sitzung” lub zmianie trybu zamówienie jest usuwane (`DELETE`), więc miejsca wracają do sprzedaży.
- Test lokalny na atrapie API: `?daten=lsitest&lsiapi=http://localhost:4300/api`.
