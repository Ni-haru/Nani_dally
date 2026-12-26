# Atelier

A digital notebook for a tailor: expenses, clients, measurements, creations and
orders. It runs on Android and iOS, works without internet, and speaks Darija,
Arabic, French and English.

## Run it on a phone

You need [Node.js](https://nodejs.org) 22.13 or newer, and the **Expo Go** app
from the Play Store or App Store.

```bash
npm install
npm start
```

Scan the QR code with Expo Go (Android) or the Camera app (iPhone). The phone and
the computer must be on the same Wi-Fi. If the phone cannot connect, use
`npm start -- --tunnel`.

`npm run web` opens a preview in the browser.

## Check the code

```bash
npm run check   # types, lint and tests
```

## How it is organised

```
app/                 Pages. The file path is the page address (Expo Router).
  (tabs)/            Home, Expenses, Clients, Creations, Reports
  orders/, settings/
src/
  components/        Shared building blocks: buttons, fields, sheets, calendar…
  hooks/             React helpers used by pages
  theme/             Colours, spacing and fonts
  i18n/locales/      The words of each language, one file per language
  services/          Rules and calculations
  repositories/      Database queries
  database/          Opening the database, and its migrations
  utils/             Money and dates
tests/               Tests, run on a real SQLite engine
```

Pages use services, services use repositories, and only repositories use the
database. ESLint stops pages and components from skipping a layer.

## Rules worth knowing

- **Money** is stored in centimes, as whole numbers: 12.50 MAD is `1250`.
- **Database changes** go in a new file in `src/database/migrations`. Never edit a
  migration that a phone has already run, or its data may be lost.
- **New text** is added to `en.ts` first. TypeScript then fails until the other
  three languages have it too.
- **Layouts** use `start` and `end`, never `left` and `right`, so that they mirror
  themselves in Arabic and Darija.

## Progress

- [x] Phase 1: foundation
- [ ] Phase 2: expenses
- [ ] Phase 3: clients and measurements
- [ ] Phase 4: materials, creations and price calculator
- [ ] Phase 5: orders and payments
- [ ] Phase 6: reports, catalogs, backup
- [ ] Phase 7: security and store builds
