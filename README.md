# Nina_dally

A digital notebook for a tailor: expenses, clients, measurements, creations and
orders. It runs on Android and iOS, works without internet, and speaks Darija,
Arabic, French and English.

> This app is a gift for my mom, because IT is built to help the people we love. ❤️

## Install it

**Android**: [download the app](https://github.com/Ni-haru/Nani_dally/releases/latest)
on the phone. Tap the `.apk` file, open it, and allow the browser to install apps
if Android asks.

**iPhone**: Apple needs a paid developer account. With one, run
`npx eas-cli build --platform ios`.

Everything stays on the phone: there is no account and no server. Make a backup in
Settings regularly.

## Run it from the code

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

## What it does

- **Expenses**: personal and tailoring money are kept apart, each with its own
  categories, filters and totals. "Everything" combines them.
- **Clients**: contact details, orders and every set of measurements. New
  measurements never replace old ones, and two dates can be compared.
- **Materials**: stock, purchases and average cost.
- **Creations**: photos, a price calculator, and stock taken automatically.
- **Orders**: status, delivery date, payments and what is left to pay.
- **Reports**: totals for any period, exported as PDF or CSV.
- **Catalog**: a PDF for clients. It never shows costs or profit.
- **Settings**: language, business profile, Moroccan ryal rate, backup and
  restore, PIN and fingerprint.

## Publish a new version

1. Raise `version` and `android.versionCode` in `app.json`.
2. Run *Actions > Android app*, then *Actions > Release* with the number of that run.
3. Check the draft on the Releases page, then publish it.

The Release step signs the app with the key in the repository secrets
`SIGNING_KEY` and `SIGNING_PASSWORD`. Keep a private copy of both: phones refuse
an update signed with another key.

## Check the code

```bash
npm run check   # types, lint and tests
```

## How it is organised

```
app/                 Pages. The file path is the page address (Expo Router).
  (tabs)/            Home, Expenses, Clients, Creations, Reports
  clients/, creations/, materials/, orders/, expenses/, catalog/, settings/
src/
  components/        Shared building blocks: buttons, fields, sheets, calendar…
  features/          Pieces that belong to one subject, and the PDF templates
  hooks/             React helpers used by pages
  theme/             Colours, spacing and fonts
  i18n/locales/      The words of each language, one file per language
  services/          Rules and calculations
  repositories/      Database queries
  database/          Opening the database, and its migrations
  storage/           Photos, files, sharing and the phone's secure storage
  utils/             Money, dates and numbers
tests/               Tests, run on a real SQLite engine
```

Pages use services, services use repositories, and only repositories use the
database. ESLint stops pages and components from skipping a layer.

## Rules worth knowing

- **Money** is stored in centimes, as whole numbers: 12.50 MAD is `1250`.
- **Database changes** go in a new file in `src/database/migrations`. Never edit a
  migration that a phone has already run, or its data may be lost.
- **Forms, lists and detail pages** are built from `form.tsx`, `ListScreen` and
  `DataScreen`. Use them before writing anything new.
- **New text** is added to `en.ts` first. TypeScript then fails until the other
  three languages have it too.
- **Layouts** use `start` and `end`, never `left` and `right`, so that they mirror
  themselves in Arabic and Darija.

## Author

Idea and creation: **Nihal Baidaoui** ([@Ni-haru](https://github.com/Ni-haru)).
Released under the [MIT License](LICENSE): anyone may reuse the code if they keep
this name with it.
