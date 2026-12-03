# Drip Burgers Menu - Setup Guide

This guide covers local development and production builds for the PostgreSQL-backed restaurant engine.

## Requirements

- Node.js 18 or newer
- npm (included with Node.js)
- pnpm (for the Express + PostgreSQL restaurant engine)
- PostgreSQL (local development database)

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

The menu catalog, images, checkout, and staff operations are served by the Express engine and stored in PostgreSQL. Strapi and the optional FastAPI menu feed are not needed to run the frontend.

To use the optional helper script on Linux or macOS:

```bash
./dev.sh
```

The helper starts Vite and runs `npm install` if `node_modules` is missing. It does not create an environment file.

To start the local PostgreSQL-backed engine and Vite:

```bash
./start-local.sh
```

The script applies local-only PostgreSQL migrations/seed, starts the engine and Vite, waits for readiness, and writes logs to a temporary directory. Press `Ctrl+C` to stop the services. Configure `DATABASE_URL` and `STAFF_JWT_SECRET` in `../restaurant-engine/.env`, then bootstrap the first owner with `pnpm bootstrap:manager`.

For phone testing, use the computer's LAN IP in `VITE_OPERATIONS_API_URL` and add the phone-facing Vite origin (for example `http://192.168.1.20:5173`) to engine `CORS_ORIGINS`.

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

The brand content uses static data. Menu, images, checkout, order status, staff authentication, payments, inventory editing, promotions, and staff accounts use the Express + PostgreSQL `restaurant-engine`:

- Orders are server-stored and shared with authenticated staff and kitchen dashboards.
- Order prices and availability are validated from the PostgreSQL menu on the server.
- Staff accounts are role-protected (owner, manager, menu admin, cashier, kitchen).
- Orders, staff, promotions, and payment records are persisted in local PostgreSQL; the engine's setup guide documents database setup and migrations.
- Customer receipt details are kept in that browser session. There is no customer account or guest order-lookup endpoint.
- Checkout details are only saved to browser local storage if the customer opts in.
- WhatsApp links open a prefilled message; the user must send it.
- Payment records can be entered by authorized staff after receiving cash or verifying an M-Pesa receipt. Optional Daraja STK Push is supported when the engine has valid production credentials, a matching PayBill/Till type, and a public HTTPS callback URL.

The Express + PostgreSQL engine is cloned separately to `../restaurant-engine`. The legacy Strapi CMS and FastAPI menu feed may remain available during migration, but the frontend no longer calls them.

The `/admin` dashboard manages menu items, categories, images, availability, homepage showcase slides, promotions, staff, and payments through the engine. A menu admin role is limited to catalog editing.

### Homepage split showcase

The homepage includes an auto-advancing split-screen feature carousel. Manage
slides in the admin dashboard, where you can create, edit, publish, reorder,
and delete content and store slide images in PostgreSQL.

Each slide can set its own autoplay duration (3–30 seconds) and pause-on-hover
behavior. Use `sort_order` to choose their sequence.

The home page uses one flyer-style menu board with side-by-side Meals and
Drinks sections and category filters. Add/quantity controls use the same
published PostgreSQL catalog as checkout. Selecting Combos & Deals shows
compact platter cards with stored descriptions and inclusions.

### Keeping the menu current

Manage the published menu in the `/admin` dashboard. Create a category for each
section (for example Single Classic Burgers, Double Classic Burgers, Drip
Crunch Chicken, Signature Burgers, Wings, Fries & Loaded Fries, Sides & Snacks,
Combos & Deals, Waffles, Milkshakes, Mojitos, and Other Drinks), then create
menu items linked to those categories. The home-page category links and the
main menu are generated from the categories/items returned by the engine, so new
sections such as drinks appear alongside food without a code change.

The local menu includes KES prices for meals and drinks and is served
dynamically from the PostgreSQL catalog. Correct an item price in the admin
dashboard; checkout revalidates the current price with the engine.

Publish each category and menu item, set availability, and add descriptions,
photos, dietary flags, and combo inclusions in the `/admin` dashboard. Images
are stored as PostgreSQL `bytea` records and served with immutable cache headers.

The canonical operations API is the local Express + PostgreSQL engine in
`../restaurant-engine`. Follow its [README](../restaurant-engine/README.md) to
create a local development database, apply migrations, bootstrap an owner,
and run the service on port 4000.

## Deployment

The frontend is prepared for the `shackro/Dripbgfront` GitHub repository and
Vercel. Import the repository with its root directory as the Vercel project
root. Use `npm run build` and `dist` (already set in `vercel.json`). Set these
**build-time** environment variables in Vercel:

- `VITE_OPERATIONS_API_URL` — the Render engine URL ending in `/api/v1`.
- `VITE_MENU_RESTAURANT_ID` — the restaurant ID configured in the engine.

The Express engine has a Render Blueprint in its repository. Keep the legacy
CMS available while importing and validating existing menu content. Set the
exact Vercel production origin in engine `CORS_ORIGINS`.

Set the engine database URL and other secrets in Render's environment
dashboard only; never put database passwords, source CMS import tokens, Daraja
credentials, or staff passwords in a `VITE_*` variable. Review the engine
catalog import dry-run before enabling its one-time production import. Confirm
`/ready` on the engine and the public menu endpoint before routing customer
traffic.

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
