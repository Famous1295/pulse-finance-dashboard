# Pulse — Household Finance Dashboard

A live, responsive dashboard for tracking multiple income sources and expense categories, with daily/monthly rollups, budgets, and trend analytics — built as a real project to manage clinic + rental income against household spending.

**This is a self-contained demo build**: it seeds itself with realistic sample data on first load, uses the browser's local storage (no backend/account needed), and runs entirely client-side. A production version of this same app also supports multi-device sync and login via Supabase.

## Features

- **Two income streams, five expense categories** — configurable structure (clinic income, rental income; clinic bills, house expenditure, vehicle — split by Car/Activa/Bike, dependent's expenses, miscellaneous)
- **Always-on Today / This Month counters** that roll over automatically without deleting history underneath
- **Interactive analytics** — 6-month income vs. expense trend, expense breakdown donut, per-category progress bars
- **Monthly budgets** with visual over/under indicators
- **Full CRUD** on every transaction, CSV export, search & date-range filtering
- **Fully responsive**, dark glass UI with live-updating "pulse" indicators
- **Persists automatically** — no save button, no data loss on refresh

## Tech stack

- React 18 + Vite
- Tailwind CSS 3
- Recharts (data visualization)
- lucide-react (icons)
- Browser localStorage for persistence (Supabase Postgres + Auth in the production variant)

## Run it locally

```bash
npm install
npm run dev
```
Then open the URL Vite prints (usually `http://localhost:5173`).

To reset the sample data at any point, use the **"Reset demo data"** button inside the app, or clear your browser's local storage for the site.

## Build for production

```bash
npm run build
```
Outputs a static site to `dist/` — deployable to Vercel, Netlify, or any static host.

## Project structure

```
src/
  components/
    HouseholdLedger.jsx   # main dashboard component
  seedDemoData.js         # generates sample transactions on first run
  App.jsx
  main.jsx                # localStorage-backed persistence layer
```

## License

MIT
