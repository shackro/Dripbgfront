# Drip Burgers Menu API

This FastAPI service reads published menu content from Strapi and exposes normalized menu and showcase feeds. It also retains legacy SQLite order/operations endpoints for compatibility, but the current frontend uses the separate Express + Supabase `restaurant-engine` as the source of truth for orders, staff, inventory, promotions, and payment records. Do not mix the legacy SQLite operations database with the engine's operational data. Menu content stays in Strapi.

## Local setup

Requirements: Python 3.10 or newer.

From the project root:

```bash
cd services/menu-api
/usr/bin/python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
```

Edit `.env` and set `MENU_RESTAURANT_ID` to the restaurant UUID used by the CMS. The local Strapi URL defaults to `http://127.0.0.1:1337`. Configure a long, unique `OPERATIONS_JWT_SECRET` and a `STAFF_ADMIN_EMAIL` / `STAFF_ADMIN_PASSWORD` pair (password must be at least 12 characters) to bootstrap the first manager. Bootstrap occurs only when the operations database contains no staff accounts.

The default operations database is `services/menu-api/data/operations.sqlite3`. Keep this file on a persistent volume in production and back it up. When using ephemeral storage, orders, staff, inventory overrides, promotions, and payment records are lost on service replacement.

Strapi must allow published reads for the `Category` and `Menu Item` content types, or the API must have a read-only Strapi API token. If using a token, set it as `STRAPI_API_TOKEN` in this service's `.env`. Never put it in a `VITE_*` variable or expose it to the browser. Do not copy production tokens or point local schema work to production.

## Promotions

The legacy operations API can store descriptive promotions in its SQLite database, but the current manager dashboard uses the Express engine's Supabase-backed promotion records. Neither list applies discounts at checkout.

Start the API locally on loopback:

```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Check `http://127.0.0.1:8000/healthz` and `http://127.0.0.1:8000/docs`. Menu data is at `http://127.0.0.1:8000/api/v1/menu`.

To use live CMS data in the frontend, configure `VITE_MENU_API_URL` as described in the root [setup guide](../../SETUP.md). The current frontend sends checkout and staff operations to `restaurant-engine`, not to this service.

```bash
cd ../..
npm run dev
```

Without `VITE_MENU_API_URL` or `VITE_OPERATIONS_API_URL`, connected checkout and operations pages show an API error rather than creating fake orders.

## API

- `GET /healthz` - process health
- `GET /api/v1/menu` - categories and menu items scoped to `MENU_RESTAURANT_ID`
- `GET /api/v1/menu?available_only=true` - only items explicitly marked available in Strapi
- `GET /api/v1/menu?category_id=<documentId>` - filter items by Strapi category document ID
- `GET /api/v1/showcase` - available best sellers and chef's choices, with medium-sized image variants when Strapi provides them
- `GET /api/v1/promotions` - legacy SQLite-backed promotions; the frontend uses the engine's public promotion endpoint
- `POST /api/v1/orders`, `/api/v1/auth/*`, and `/api/v1/ops/*` - legacy compatibility routes; do not use them as the current frontend's operational API

The response follows the actual CMS schema (`is_available`, `is_halal`, `is_vegetarian`, `is_vegan`, `status_badge`, `spice_level`, `category`, `image`, `inclusions`, and `suggested_addons`). It does not use a status bitmask because the CMS schema has no bitmask field.

Legacy order submission supports an `Idempotency-Key`; its staff endpoints require a signed bearer token and role authorization. The current frontend's orders and staff data are stored by `restaurant-engine`. Guest order reads are not exposed; receipt details are stored in the customer's browser session.

## Deployment

The frontend is a static Vite build deployed separately to Vercel. This
directory includes a Render Blueprint for the FastAPI menu feed. When importing
the frontend repository as a separate Render service, set its root directory
to `services/menu-api`. The Blueprint pins Python via `.python-version`, runs
`pip install -r requirements.txt`, and starts with:

```bash
uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

Set `STRAPI_URL`, `MENU_RESTAURANT_ID`, exact `MENU_API_CORS_ORIGINS`, and a
private read-only `STRAPI_API_TOKEN` if required in Render's environment
dashboard. Set `STRAPI_URL` to the CMS origin without `/api`. The legacy SQLite operations routes are retained for compatibility
only; do not configure the frontend to use them. The default SQLite file is
ephemeral on Render and must not be treated as production storage. Deploy the
Express engine separately for staff and order operations, following its
README. Set `VITE_MENU_API_URL=https://<deployed-menu-api-host>/api/v1/menu`
and `VITE_OPERATIONS_API_URL=https://<deployed-engine-host>/api/v1` in Vercel's
build environment. Vite embeds these URLs at build time, so redeploy after
changing them.

## Tests

From this directory:

```bash
python -m unittest discover -s tests -v
```
