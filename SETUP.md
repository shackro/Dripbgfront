# Drip Burgers Menu - Setup Guide

This guide covers local development, production builds, and the current demo limitations.

## Requirements

- Node.js 18 or newer
- npm (included with Node.js)
- pnpm (for the Express + PostgreSQL restaurant engine)
- Python 3.10 or newer (for the optional FastAPI menu feed)

Check your installed versions:

```bash
node --version
npm --version
```

## Install dependencies

From the project directory:

```bash
npm install
```

## Start the development server

```bash
npm run dev
```

Open the local URL printed by Vite, usually <http://localhost:5173/>.
Stop the server with `Ctrl+C`.

For connected menu data, checkout, and staff dashboards, configure the local CMS, menu feed, and Express engine below. The Express engine uses PostgreSQL for orders and staff operations; the frontend no longer uses the FastAPI service's legacy SQLite operations routes.

To use the optional helper script on Linux or macOS:

```bash
./dev.sh
```

The helper starts Vite and runs `npm install` if `node_modules` is missing. It does not create an environment file.

To start the complete local stack (Strapi, the FastAPI menu feed, the Express operations engine, and Vite) from this directory:

```bash
./start-local.sh
```

The script uses the existing local dependencies, creates `../restaurant-engine/.env` from its example if needed, waits for each service, and writes logs to a temporary directory. Press `Ctrl+C` to stop the services. Set up the engine's local PostgreSQL database and Strapi credentials before using checkout or manager operations.

## Available commands

```bash
npm run dev      # Start Vite's development server
npm run build    # Create the production build in dist/
npm run preview  # Serve the production build locally
```

To verify a production build locally:

```bash
npm run build
npm run preview
```

Vite prints the local preview URL after the preview server starts.

## Project routes

- `/` - Home
- `/menu` - Browse menu categories and dishes
- `/dish/:id` - View a dish
- Cart and checkout open in the bottom drawer after adding a menu item
- `/table/:tableId` - Table ordering
- `/brand` - Brand and stories
- `/orders` - Orders placed in this browser session
- `/receipt/:orderId` - Digital receipt details saved in this browser session
- `/staff/login` - Staff sign-in
- `/staff` - Authenticated order and payment-record board
- `/kitchen` - Authenticated kitchen order display
- `/admin` - Manager menu availability, promotions, and staff account manager

## Data and integrations

The brand content uses static data. The menu is read from Strapi through the FastAPI menu feed. Checkout, order status, staff authentication, payments, inventory editing, promotions, and staff accounts use the Express + PostgreSQL `restaurant-engine`:

- Orders are server-stored and shared with authenticated staff and kitchen dashboards.
- Order prices and add-on eligibility are validated from the current CMS menu on the server.
- Staff accounts are role-protected (manager, cashier, kitchen); managers can manage availability, promotions, and staff accounts.
- Orders, staff, promotions, and payment records are persisted in local PostgreSQL; the engine's setup guide documents database setup and migrations.
- Customer receipt details are kept in that browser session. There is no customer account or guest order-lookup endpoint.
- Checkout details are only saved to browser local storage if the customer opts in.
- WhatsApp links open a prefilled message; the user must send it.
- Payment records can be entered by authorized staff after receiving cash or verifying an M-Pesa receipt. Optional Daraja STK Push is supported when the engine has valid production credentials, a matching PayBill/Till type, and a public HTTPS callback URL.

The Strapi CMS and Express engine are separate local repositories at `../restaurant-menu-cms` and `../restaurant-engine`. Strapi owns categories, menu items, and images; the engine owns orders and staff operations. The FastAPI service under `services/menu-api` provides the normalized public menu feed and still contains legacy SQLite operations routes that the frontend does not call.

The `/admin` operations dashboard edits menu availability through the engine's server-side Strapi credentials, manages descriptive promotions and staff accounts in PostgreSQL, and displays the payment ledger. For full menu content editing (names, descriptions, categories, prices, and images), use the Strapi admin panel; its restaurant-scoped permissions remain authoritative.

### Homepage split showcase

The homepage includes an auto-advancing split-screen feature carousel. Its
published slides come from Strapi's **Homepage Showcase Slide** collection
(`/admin` → Content Manager → Homepage Showcase Slide). Create and publish one
entry per tab, set the restaurant ID to the same value as
`MENU_RESTAURANT_ID`, and choose its media, tab label, headline, body, CTA,
accent, order, and media alignment. Upload an image/video or provide a direct
media URL. Entries without media are ignored. If no published slides are
available, the homepage displays its built-in Drip Burgers slides.

Each slide can set its own autoplay duration (3–30 seconds) and pause-on-hover
behavior. Use `sort_order` to choose their sequence. Enable the
`showcase-slide.find` permission for the Public role in Strapi's Users &
Permissions settings so the menu feed can read published slides. The
FastAPI menu feed exposes these records at `/api/v1/homepage-showcase`.
For a local SQLite CMS, `cd ../restaurant-menu-cms && npm run seed:showcase`
creates three editable starter slides without overwriting existing entries.

The home page uses one flyer-style menu board with side-by-side Meals and
Drinks sections and category filters. Add/quantity controls use the same
published CMS records as checkout, which revalidates the current price with
the Express engine. Selecting Combos & Deals shows compact platter cards with
CMS descriptions and inclusions rather than hard-coded bundle contents.

### Keeping the menu current

Manage the published menu in the Strapi admin panel. Create a category for each
section (for example Single Classic Burgers, Double Classic Burgers, Drip
Crunch Chicken, Signature Burgers, Wings, Fries & Loaded Fries, Sides & Snacks,
Combos & Deals, Waffles, Milkshakes, Mojitos, and Other Drinks), then create
menu items linked to those categories. The home-page category links and the
main menu are generated from the categories/items returned by the CMS, so new
sections such as drinks appear alongside food without a code change.

For a fresh local CMS database, run `npm run seed:menu` from
`../restaurant-menu-cms` to publish the development menu categories and
products. The script is restricted to local SQLite, preserves existing
content and price corrections, and aligns seeded records with the engine's
local restaurant ID.

The local menu includes KES prices for meals and drinks and is served
dynamically from the published CMS catalog. Correct an item price in Strapi
when needed; checkout revalidates the current published price with the engine.
An item without a CMS price remains unavailable for checkout. The current CMS
catalog stores one price per restaurant item, not separate branch prices.

Publish each category and menu item, set availability, and add descriptions,
photos, dietary flags, and combo inclusions in Strapi. The home page's single
Meals and Drinks menu board and category links use the same CMS records; prices
and availability from the CMS remain authoritative at checkout.

Managers who need full CMS editing need both an Engine manager account and a Strapi `Restaurant Manager` admin account with a matching Manager Assignment. Other staff roles are managed only in the Engine and do not receive CMS access automatically. See the [CMS onboarding instructions](../restaurant-menu-cms/README.md).

### Run the local CMS

In another terminal:

```bash
cd ../restaurant-menu-cms
HOST=127.0.0.1 npm run develop
```

Strapi runs at <http://localhost:1337/admin>. It uses local SQLite unless configured otherwise. The engine needs a server-only Strapi API token with published read access to categories/menu items and permission to update menu-item availability. Never expose this token in a `VITE_*` variable.

### Run the local live-menu stack

The FastAPI menu feed is in `services/menu-api`. Follow its [README](./services/menu-api/README.md) for its local environment and start it on `127.0.0.1:8000`. It reads published menu data from the local Strapi instance at `127.0.0.1:1337`. Do not use its legacy SQLite `/ops` routes as the source of staff/order data.

The canonical operations API is the local Express + PostgreSQL engine in `../restaurant-engine`. Follow its [README](../restaurant-engine/README.md) to create a local development database, apply its SQL migrations, configure `DEFAULT_BRANCH_ID` and a server-only Strapi token, bootstrap a manager, and run the service on `127.0.0.1:4000`. The CMS must use local SQLite or a dedicated development database, never production.

If a root `.env` does not exist, copy `.env.example` to create it. If one already exists, preserve its settings and set `VITE_MENU_API_URL=http://127.0.0.1:8000/api/v1/menu` and `VITE_OPERATIONS_API_URL=http://127.0.0.1:4000/api/v1`; then restart Vite. When the menu feed or engine is unavailable, the frontend shows an API error rather than creating fake successful orders.

## Deployment

The frontend is prepared for the `shackro/Dripbgfront` GitHub repository and
Vercel. Import the repository with its root directory as the Vercel project
root. Use `npm run build` and `dist` (already set in `vercel.json`). Set these
**build-time** environment variables in Vercel:

- `VITE_MENU_API_URL` — the Render menu-feed URL ending in `/api/v1/menu`.
- `VITE_OPERATIONS_API_URL` — the Render engine URL ending in `/api/v1`.
- `VITE_STRAPI_URL` and `VITE_MENU_RESTAURANT_ID` — the public CMS URL and
  restaurant ID used by the published catalog.

The FastAPI menu feed, Express operations engine, and Strapi CMS have Render
Blueprints in their respective repositories. Deploy the CMS first, then the
menu API and engine, and deploy the frontend last. Set the exact Vercel
production origin in the Render `CORS_ORIGINS` and `MENU_API_CORS_ORIGINS`
values. Vercel previews need their exact origins added too if they must call
these APIs.

The engine and CMS require separate production PostgreSQL databases. Set
database URLs and other secrets in Render's environment dashboard only; never
put a database password, Strapi token, Daraja credential, or manager password
in a `VITE_*` variable. Follow each service README for first-deploy schema,
manager-account, CMS, and payment setup. Confirm `/ready` on the engine and
`/healthz` on the menu API before routing customer traffic.

The PWA is configured in `vite.config.js`; installability and service-worker behavior should be tested on localhost or an HTTPS deployment.

## Troubleshooting

### Port 5173 is already in use

Choose another port:

```bash
npm run dev -- --port 5174
```

### Dependencies are missing or inconsistent

Install the dependencies from the lockfile:

```bash
npm ci
```

If `npm ci` reports a lockfile mismatch after dependency changes, use `npm install` to update the local install and lockfile.

### A page route returns 404 on deployment

Configure the host to rewrite unknown paths to `index.html`, so React Router can resolve routes such as `/menu` and `/receipt/:orderId`.
