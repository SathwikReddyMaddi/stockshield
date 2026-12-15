# StockShield — Inventory Expiry & Waste Prevention Platform

Track lots across locations, issue the earliest eligible stock, and see the value tied up in expired inventory. This single-organization portfolio application uses React, Vite, React Router, Axios, Recharts and CSS with Flask, SQLAlchemy, Alembic via Flask-Migrate, JWT-Extended, CORS, Marshmallow and pytest.

[![CI](https://github.com/SathwikReddyMaddi/stockshield/actions/workflows/ci.yml/badge.svg)](https://github.com/SathwikReddyMaddi/stockshield/actions/workflows/ci.yml)
![Python 3.11](https://img.shields.io/badge/Python-3.11-blue)
![React 19](https://img.shields.io/badge/React-19-149eca)
[![MIT license](https://img.shields.io/badge/license-MIT-green)](LICENSE)

## Live Demo

- Frontend (Vercel) — pending first deployment
- Backend API (Render) — pending first deployment

Use admin@stockshield.test, manager@stockshield.test or staff@stockshield.test with the public demo password `DemoStock!42`. All visitors share the same inventory. Only enter fictional data.

## Features

- Trace lots and transfers, review adjustments, and preview FEFO allocations.
- Find products by SKU, scan batch codes, and filter by supplier or expiry.
- Review expiring stock, monitor low inventory, and export wastage as CSV.

## UI/UX

Inter and Plus Jakarta Sans are bundled locally. CSS tokens control color, spacing, elevation, type and motion. The interface follows the system theme on first use and remembers the header toggle. Use Ctrl+K or Cmd+K to jump to a page, product or lot. The desktop sidebar collapses, and small screens use a navigation drawer and horizontally scrollable tables with a pinned first column.

Keyboard users can open row details with Enter and dismiss dialogs with Escape. Status labels combine text and icons. Reduced-motion preferences disable decorative animation. The bell shows active expiry alerts because the API does not track read state. Report dates filter the table only. The export includes all expired inventory. Client-side filters fetch all matching pages, which increases network use for large catalogs.

## Run locally

From the repository root in PowerShell with Python 3.11 and Node 24, use two terminals. The demo setup is for an empty database only.

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
flask db upgrade
flask seed-demo
flask run
```

```powershell
cd frontend
Copy-Item .env.example .env
npm ci
npm run dev
```

Open http://localhost:5173. The API defaults to http://127.0.0.1:5000. Set VITE_API_URL in frontend/.env for another host. On Unix activate with `source .venv/bin/activate` and copy the environment file with cp.

### Demo accounts

All three use `DemoStock!42`. These public credentials are exclusively for local demos. Dashboard data is illustrative, with 20 products across five categories, five suppliers, three locations and 80 lots.

|Login|Access|
|---|---|
|admin@stockshield.test|All features including users, alert settings and audit history|
|manager@stockshield.test|Catalog, receiving, transfers, approvals and reports plus staff features|
|staff@stockshield.test|Browse, scan into search with a keyboard scanner, issue, request adjustments and view warnings|

Try Stock Out with Greek yogurt at Central and move the slider to 70. The preview is read-only. Confirming runs allocation again against current stock. Batch search accepts a lot number, SKU or name. Use the stock ID from that table for transfers and adjustment requests.

## Architecture

React sends bearer tokens through Axios. A shared refresh request retries expired access once. Session storage is tab-scoped. Logout invalidates all sessions for that user. Flask checks the current database role on each protected request. Only login and refresh accept credentials other than an access token. Registration is admin-only. Marshmallow validates requests. Services apply changes inside the request transaction. The database owns uniqueness and nonnegative stock constraints.

```mermaid
erDiagram
 categories ||--o{ products : groups
 products ||--o{ batches : identifies
 suppliers ||--o{ batches : supplies
 batches ||--o{ batch_stock : holds
 locations ||--o{ batch_stock : stores
 batch_stock ||--o{ stock_transactions : records
 batch_stock ||--o{ stock_adjustments : corrects
 users ||--o{ stock_transactions : performs
 users ||--o{ audit_logs : generates
 users ||--o{ stock_adjustments : requests
 users o|--o{ stock_adjustments : reviews
 batches ||--o{ alerts : triggers
```

### Allocation and accounting

The pure allocate_stock function sorts by expiry and batch ID and takes the minimum of the available and remaining quantities. Sorting costs O(n log n) time with O(n) space. For B101 (40 units, 30 days), B102 (25, 5 days) and B103 (60, 15 days), issuing 35 takes 25 from B102 and 10 from B103. Blocked and expired lots are excluded. Expiry today remains eligible through the server's calendar day.

SQLite uses BEGIN IMMEDIATE for writes. PostgreSQL uses row locks and an advisory lock per idempotency key. Conditional updates and a stock check constraint protect the balance. A shortage aborts the transaction. Each signed movement has an audit entry. Send a unique Idempotency-Key header per logical stock-out and reuse it on transport retries. The receipt stores the entire response and binds it to the actor, path and payload. Reuse with changed input returns 409.

Batch numbers are globally unique. Stock value covers all on-hand units. Loss means expired units still held at acquisition cost, grouped by expiry month. Adjustments can change earlier months. This is an exposure estimate, not a historical write-off ledger. All amounts are integer INR paise. Dashboard expiry counts are lots, including today. Low stock compares usable units across locations with the product threshold, inclusive. Live warnings include products without batches. Persisted alerts require a batch and use the latest lot as the low-stock anchor.

## API

All routes are relative to the API host. Lists accept page and size (default 15, maximum 100) and return items, total and page. Errors include error and optionally fields.

|Method|Path|
|---|---|
|POST|/auth/login, /auth/register, /auth/refresh, /auth/logout|
|GET|/auth/me, /users, /audit|
|PATCH|/users/:id, /settings|
|GET, POST|/products, /categories, /suppliers, /locations|
|PATCH|/products/:id, /batches/:id|
|POST|/products/import|
|GET|/batches, /batches/:id, /inventory/transactions|
|POST|/inventory/stock-in, /inventory/stock-out, /inventory/preview, /inventory/transfer|
|GET, POST|/adjustments|
|PATCH|/adjustments/:id/approve|
|GET|/alerts/expiry, /alerts/low-stock, /analytics/overview|
|GET|/reports/wastage, /reports/export|

Upload a UTF-8 multipart CSV in field file with exact header `name,sku,category_id,reorder_level`. Request limit is 1 MiB. Invalid rows cancel the import. Batch filters include search, status (expired, soon, safe, blocked), location_id, product_id and sort (expiry, quantity, name).

## Testing

Run `python -m pytest -q` in backend for SQLite. To run the same tests against PostgreSQL, set TEST_DATABASE_URL to a separate PostgreSQL test database whose user can create schemas. Each test migrates an isolated schema and removes it afterwards. Never use a customer database. Run `python -m pytest -q -k "concurrent or repeat or transfer"` for the locking and rollback checks.

GitHub Actions tests both databases, checks Gunicorn startup with Redis, seeds twice, runs the expiry command, checks login throttling, and runs the Vite build.

## Deployment

This Blueprint is for a **public, disposable demo**. Anyone with the published admin credentials can edit data, change account access or create users. Keep real inventory, customer records, private credentials and external integrations out of this environment. For a private deployment remove the seed command and demo shortcuts before first boot, then use `flask create-admin` in a trusted shell.

### Render

1. Sign in at [Render](https://dashboard.render.com/), connect GitHub, choose **New → Blueprint**, and select `SathwikReddyMaddi/stockshield`, branch `main`, file `render.yaml`.
2. Review the billing estimate before applying. The Blueprint uses Singapore, a free web service, private free Key Value for rate limiting, paid persistent PostgreSQL with 1 GB of storage, and a paid daily cron job. Free Render Postgres expires after 30 days. Check [pricing](https://render.com/pricing) and [cron pricing](https://render.com/docs/cronjobs).
3. Set CORS_ORIGINS to the final frontend origin if known, or `https://pending.invalid` until Vercel assigns it. Render generates separate random secrets and supplies private connection strings. Do not paste secrets into Git, Vercel or chat.
4. Apply the Blueprint. On each web start, Flask upgrades the database and seeds the demo only if no accounts exist. Gunicorn starts after both commands succeed. This handles migrations on the free plan without a paid pre-deploy hook. Back up the database before schema changes.
5. Copy the public HTTPS web service URL from Render and check `/health` for HTTP 200 and `{"status":"ok"}`. The cron job runs `flask run-expiry-check` at 02:00 UTC daily. In-process scheduling stays disabled in production.

### Vercel

1. In [Vercel](https://vercel.com/new), import the same repository, select the Vite preset, set Root Directory to `frontend`, Build Command to `npm run build`, and Output Directory to `dist`.
2. Set VITE_API_URL to the Render HTTPS service origin, without a trailing slash or /api suffix. Deploy. The SPA rewrite in frontend/vercel.json supports refreshing nested routes.
3. Copy the stable production origin, not a preview URL. In Render → stockshield-api → Environment, replace CORS_ORIGINS with that exact origin (for example `https://your-project.vercel.app`). Save and redeploy. Update the pending links above after verification.
4. Push to main for linked automatic deployments. For manual redeploys select **Deploy latest commit** on Render and **Redeploy** on Vercel. Changing VITE_API_URL requires a new frontend build.

| Variable | Location | Source |
|---|---|---|
| FLASK_ENV | Render | production via Blueprint |
| DATABASE_URL | Render | Internal Postgres connection, normalized to psycopg2 |
| JWT_SECRET_KEY, SECRET_KEY | Render | Independently generated by Render |
| CORS_ORIGINS | Render web | One exact HTTPS origin entered manually |
| LIMIT_STORAGE | Render | Private Redis-compatible Key Value URL |
| ENABLE_SCHEDULER | Render | 0 via Blueprint |
| PYTHON_VERSION | Render | Pinned in the Blueprint |
| VITE_API_URL | Vercel | Render web origin entered manually, public at build time |

For a manual setup without a Blueprint, generate each secret separately with `python -c "import secrets; print(secrets.token_urlsafe(48))"` and paste the results only into Render's secret fields.

### Verify a deployment

- Open the frontend, refresh /stock-out, sign in with each demo account, and check dashboard charts and the browser console for CORS failures.
- On fresh seed data, select Greek yogurt at Central and preview 35 units. Expect 35 from LOT-102-2. Confirm once. Check 15 remaining in Batches, redeploy the web service, and check the same balance. Public demo data can change.
- Using a staff bearer token, expect HTTP 403 from PATCH /adjustments/1/approve. Check cron logs after a manual trigger.
- A sleeping free API may take 30–60 seconds to wake. The login screen displays a message during the wait.


## Screenshots

![Dashboard](docs/screenshots/dashboard.png)
![FEFO allocation](docs/screenshots/stock-out.png)
![Dashboard in dark mode](docs/screenshots/dashboard-dark.png)

<details>
<summary>Login, catalog, alerts and mobile</summary>

![Login](docs/screenshots/login.png)
![Products](docs/screenshots/products.png)
![Batches](docs/screenshots/batches.png)
![Alerts](docs/screenshots/expiry-alerts.png)
<img src="docs/screenshots/mobile.png" width="360" alt="Mobile dashboard">

</details>

To reproduce the browser checks with both local servers running on the demo database, run `node verify.mjs` from frontend with Microsoft Edge installed. The script refreshes the screenshot files and exercises each role at 1440, 820 and 390 pixels.

## Resume bullets

- Built a role-based React and Flask inventory platform with batch-level tracking, CSV validation and expiry-loss analytics.
- Implemented greedy FEFO allocation with atomic signed movements, idempotent retries and concurrent checkout tests.

## Likely interview questions

- **FEFO vs FIFO?** FEFO uses shelf life. A later delivery can expire sooner.
- **Why separate products and batches?** A SKU has shared descriptive data while each lot has its own cost, supplier and expiry.
- **How do you prevent negative stock?** Lock candidate rows, update only sufficient balances, and enforce a database check.
- **Why transactions?** A transfer or multi-lot issue must commit every balance and ledger change together.
- **Why avoid floats?** Integer paise represent currency exactly without binary rounding drift.
- **Why idempotency keys?** A lost response can be retried without issuing inventory twice.