# Account Activity Timeline

An accessible, full-stack sample project by **Venkata Lakshmi Kothapalli** (Full Stack Developer) — a month-grouped account activity timeline for a fictional insurance/retirement customer account, with a running balance, filters, a detail drawer, flags/notes, and CSV export. **Fictional sample data only**: no real accounts, customers, or proprietary data.

![Architecture diagram](docs/architecture.svg)

## Features
- 29 fictional activity events (Jul 2026 – Jan 2027) across four sample products (Term Life, Whole Life, Retirement Annuity, Long-Term Care): premiums, contributions, a claim submitted → paid, dividend, refund, withdrawal, interest, a fee, and informational events (beneficiary change, documents, security sign-in, policy change)
- **Money as integer cents**, signed from the account's perspective: positive = money in, negative = money out, 0 = informational. No floating-point money anywhere
- **Running balance with a strict rule**: only *Completed* money events move it. The failed premium (Sep 16), the pending premium (Dec 9), the scheduled premium (Jan 1) and all informational events show a balance but never change it. Opening $6,240.18 → money in $2,419.65, money out −$4,287.00, net −$1,867.35 → current balance **$4,372.83**
- **Month-grouped timeline**: each month heading shows the matching count and that month's completed net (e.g. July 2026: 5 events, −$766.10; December's net excludes the pending premium)
- Filters for category, status, product, direction (in / out / informational), date range, amount range (absolute dollars), flagged-only, and keyword search; sorting by newest, oldest, largest or smallest amount; server pagination with page clamping — all validated with per-field errors
- **Detail drawer**: description, channel, reference, balance before/after, status history, and related activity sharing the same reference (claim submitted ↔ claim payout; failed draft ↔ successful retry)
- **Flag for review + note** editing (`PATCH`, note capped at 280 characters), and **CSV export** that respects the current filters
- Accessible UI: labelled filters, status/direction as text (never color-only), live-region summary and page info, visible focus, descriptive detail buttons, focus moved to the drawer heading

## Tech stack
React.js, TypeScript, JavaScript (ES6+), HTML5, CSS3, Node.js (built-in `http` REST API), REST APIs, WCAG accessibility. Tests use Node's built-in test runner; the same logic is structured for Jest / React Testing Library in a larger app.

## Architecture / flowchart
```mermaid
flowchart LR
  A[Timeline UI<br/>React + TypeScript] -->|GET /api/activities| B[REST API<br/>Node.js, validated]
  B --> C{Running balance<br/>completed money only}
  C --> D[Month groups<br/>count + completed net]
  B --> E[Detail drawer<br/>history + related]
  B --> F[Flag + note<br/>PATCH, validated]
  B --> G[CSV export<br/>same filters]
```

## Run it (zero install)
```bash
node server/server.js
# open http://localhost:3012
```
The Node server serves a demo page (`public/index.html`) plus the API, so it runs with no dependencies. The React/TypeScript source for the same timeline lives in `src/` (`App.tsx`, `components/AccountActivityTimeline.tsx`, `types.ts`).

Try it: filter to Failed and open the detail drawer to see the related successful retry; filter Direction = Money in and check the five credits; set Min $400 to isolate contributions, the claim payout and the withdrawal; flag the claim payout, add a note, then download the CSV with those filters applied.

## API
- `GET /api/meta` — account, products, categories, statuses, directions, sorts, channels, summary
- `GET /api/summary` — counts by status/category/product/month, money in/out/net, opening and current balance
- `GET /api/activities?category=Premium&status=Completed&product=term-life&direction=out&from=2026-10-01&to=2026-10-31&minAmount=100&maxAmount=250&q=premium&flaggedOnly=true&sort=amount-desc&page=1&pageSize=10` — filtered, month-grouped, paginated activity → `200 { total, page, totalPages, groups, summary, results }` or `422 { ok: false, errors }`
- `GET /api/activities/:id` — one activity with status history and related events (`404` for unknown ids)
- `PATCH /api/activities/:id` `{ "flagged": true, "note": "…" }` — flag/note update (`422` for invalid input)
- `GET /api/export.csv?<same filters>` — CSV download of the filtered activity
- `GET /api/health` — `{ status: "ok", sampleDataOnly: true }`

## Tests
```bash
npm test   # node --test tests/activity.test.js
```
13 tests cover the seed summary and exact balances, the completed-only balance rule, month-group nets, combined/date/amount filters, sorting, per-field validation, detail history and related events, flag/note validation and persistence, CSV export, and money formatting. All 13 pass.

## What this demonstrates
One shared core (`lib/activity.js`) used by the API and tests, so the timeline, summary, drawer and CSV can never disagree; integer-cents money with an explicit sign convention; a balance rule that treats pending/failed/scheduled honestly instead of pretending they settled; related-event linking by reference (the pattern behind claim and payment-retry views); and an accessible timeline UI — the core patterns behind account activity screens in insurance and finance portals.
