# Plutus

**An open-source, local-first personal finance agent.** Track your net worth and
transactions, chat with an AI that can actually see your numbers, and — if you
want — earn a **data dividend** by selling anonymized, aggregated slices of your
data instead of being the product.

Think of the classic net-worth-and-transactions tracker, rebuilt around an AI
agent and a consent-first data economy. Free, self-hostable, MIT-licensed.

![pages: Dashboard · Accounts · Transactions · Agent · Data Dividend · Settings](https://img.shields.io/badge/status-v0.1-36d399)

---

## Why Plutus

Most finance apps make money by either selling your data without a cut or
locking insights behind a subscription. Plutus takes a different stance:

1. **Local-first.** Every account, transaction, and snapshot lives in your
   browser (`localStorage`), behind a small repository layer. Nothing is
   uploaded in the background — ever.
2. **The agent works for you.** A Claude-powered agent answers questions about
   *your* finances using read-only tools over a snapshot you send only when you
   hit "send". The API key stays on your server; the browser never sees it.
3. **A data dividend, not data extraction.** If you opt in, you choose exactly
   which **coarse, aggregated** categories to contribute (bands and
   percentages — never balances, account numbers, merchants, or individual
   transactions) and earn a share. You can preview the exact payload and turn it
   off anytime.

---

## Features

- **Net worth** across assets and liabilities, with a live history chart.
- **Accounts** — checking, savings, investments, retirement, crypto, real
  estate, vehicles, plus credit cards, loans, and mortgages.
- **Transactions** — income / expense / transfer, categorized, searchable.
- **Dashboard** — net-worth curve, asset allocation, monthly cash flow, top
  spending, recent activity.
- **Agent** — a chat assistant with tools: `get_net_worth`, `list_accounts`,
  `spending_by_category`, `query_transactions`, `monthly_cash_flow`.
- **Data Dividend** — granular consent toggles, a live "exactly what would be
  shared" preview, a buyer marketplace, estimated earnings, and an earnings
  ledger.
- **Your data** — export to JSON, reset the demo dataset, or erase everything.

---

## Architecture

```
plutus/
├── web/      Vite + React + TypeScript. Local-first. No backend required to
│             track finances. Tiny hash router, hand-rolled SVG chart, custom
│             CSS design system — minimal dependencies.
│   └── src/
│       ├── lib/        finance math, storage, formatting, seed data,
│       │               data-dividend anonymization, agent API client
│       ├── state/      StoreContext — owns state, persistence, mutations
│       ├── components/ layout, router, chart, UI primitives, icons
│       └── pages/      Dashboard, Accounts, Transactions, Agent,
│                       DataDividend, Settings
│
└── server/   Express + the Anthropic SDK. Holds the API key. Runs the agent
    └── src/   loop with finance tools over the snapshot the client sends.
        ├── tools.ts   tool schemas + pure, read-only executors
        ├── agent.ts   the tool-use agent loop (claude-opus-4-8)
        └── index.ts   /api/health and /api/agent/chat
```

**Privacy boundary.** The web app is fully functional offline. The only time
data leaves the device is (a) when you send an agent message — the current
snapshot is POSTed to *your* server, which forwards it to Claude — or (b) if you
explicitly enroll in the data dividend and collect a payout. The dividend
payload is built client-side in `web/src/lib/dividend.ts` so you can audit it.

---

## Getting started

Requires **Node 18+** (developed on Node 22).

```bash
cd plutus
npm install          # installs both workspaces (web + server)
npm run dev          # starts the web app and the agent server together
```

- Web app: http://localhost:5173
- Agent server: http://localhost:8787 (the web dev server proxies `/api` here)

On first run you'll land on a populated demo dataset. Reset or erase it anytime
from **Settings → Your data**.

### Enabling the AI agent

The agent is optional — tracking, charts, and the data dividend all work
without it.

```bash
cp .env.example server/.env
# edit server/.env and set ANTHROPIC_API_KEY=...
npm run dev:server   # restart the server
```

Get a key from the [Anthropic Console](https://console.anthropic.com/). Without
a key, the agent politely reports that it's disabled. The model and effort are
configurable via `PLUTUS_MODEL` (default `claude-opus-4-8`) and `PLUTUS_EFFORT`
(default `medium`).

### Useful scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Web + agent server with hot reload |
| `npm run dev:web` | Web app only |
| `npm run dev:server` | Agent server only |
| `npm run build` | Production build of the web app |
| `npm run typecheck` | Type-check both workspaces |

---

## How the data dividend works

Each category you enable contributes one **aggregated** field:

| Category | What's shared | What's never shared |
| --- | --- | --- |
| Net-worth band | A bucket like `$50k–100k` | Your actual net worth |
| Spending mix | Category split as rounded % | Amounts, merchants, dates |
| Income band | A coarse income bucket | Exact income, employer |
| Asset allocation | Asset-class split as rounded % | Balances, institutions |
| Demographics | Age band + region you type in | Anything you don't enter |

Buyers in the marketplace bid for categories; you're paid in proportion to what
you share. The **"Exactly what would be shared"** panel renders the full payload
live, so there are no surprises.

> The marketplace and payouts in v0.1 are a faithful **simulation** of the model
> — there's no real buyer network or money movement yet. The consent, banding,
> and anonymization logic is real and is the part meant to be audited and built
> on.

---

## Roadmap

- Real, signed data-exchange protocol + actual buyer settlement
- Bank sync (Plaid / open banking) behind the same local-first boundary
- Budgets, goals, and recurring-transaction detection
- Encrypted multi-device sync (end-to-end), optional
- Agent: proactive insights, scheduled check-ins, "what-if" simulations
- Import from CSV / Mint / other trackers

---

## Security & disclaimers

- Plutus is not a licensed financial, tax, or investment advisor. The agent says
  as much when it matters.
- Treat `server/.env` like any secret. The key is never sent to the browser.
- This is v0.1 software — review the code before trusting it with real data, and
  keep backups via **Export JSON**.

## License

MIT — see [LICENSE](./LICENSE). Contributions welcome.
