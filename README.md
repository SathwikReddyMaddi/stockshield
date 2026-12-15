# StockShield — Inventory Expiry & Waste Prevention Platform

Track lots across locations, issue the earliest eligible stock, and see the value tied up in expired inventory. This single-organization portfolio application uses React, Vite, React Router, Axios, Recharts and CSS with Flask, SQLAlchemy, Alembic via Flask-Migrate, JWT-Extended, CORS, Marshmallow and pytest.

[![CI configuration](https://img.shields.io/badge/CI-GitHub_Actions-5443ce)](.github/workflows/ci.yml)
![Python 3.11](https://img.shields.io/badge/Python-3.11-blue)
![React 19](https://img.shields.io/badge/React-19-149eca)
[![MIT license](https://img.shields.io/badge/license-MIT-green)](LICENSE)

[Live demo · coming soon](#screenshots)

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
Copy-Item ../.env.example .env
flask db upgrade
flask seed-demo
flask run
```

```powershell
cd frontend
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

## Testing and deployment

Run `python -m pytest -q` in backend and `npm run build` in frontend. GitHub Actions also migrates and seeds a fresh SQLite database.

- For a clean installation use `flask create-admin you@example.org` instead of demo seeding. Create categories, suppliers and locations before receiving stock.
- Configure a long random JWT_SECRET_KEY shared by workers. The development fallback rotates at startup. Restrict FRONTEND_URL to trusted comma-separated origins. Use HTTPS, a production WSGI server, a shared limiter store with its driver installed, and SPA fallback to index.html for frontend/dist.
- Persist backend/instance for SQLite or install psycopg and configure DATABASE_URL with postgresql+psycopg:// credentials. Back up before migrations. Re-run concurrency tests against an isolated PostgreSQL database by adapting the SQLite fixture before rollout.
- Schedule `flask run-expiry-check` daily or enable ENABLE_SCHEDULER=1 on exactly one long-running process without reload for 02:00 UTC. In-app warnings are live. Email delivery is a stub.
- Review token storage and content security policy before public deployment. Load-test large catalogs since reports aggregate on the server in memory.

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