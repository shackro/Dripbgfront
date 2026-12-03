# Production deployment

## Architecture

- **Frontend:** React/Vite on Vercel.
- **API and admin:** the Express `restaurant-engine` on Render.
- **Database and menu images:** PostgreSQL configured through the engine's
  `DATABASE_URL`; image bytes are stored in PostgreSQL.
- **Legacy Strapi:** migration source only. The live frontend and engine do not
  depend on it for menu reads, checkout, staff, or operations.

The engine resolves item prices, availability, add-ons, and restaurant
ownership from PostgreSQL when creating orders. Do not configure frontend
traffic to use the old FastAPI menu feed or Strapi.

## Deploy the engine

Create a Render Web Service from the engine repository and use the included
`render.yaml` Blueprint. Configure a managed PostgreSQL database and set the
Blueprint's private values in Render:

- `DATABASE_URL`
- `STAFF_RESTAURANT_ID` and `DEFAULT_BRANCH_ID` (UUIDs; the restaurant must
  match `VITE_MENU_RESTAURANT_ID`)
- `RESTAURANT_NAME` and `DEFAULT_BRANCH_NAME`
- `STAFF_ADMIN_USERNAME` or `STAFF_ADMIN_EMAIL`, plus `STAFF_ADMIN_PASSWORD`
- `CORS_ORIGINS` with the exact production Vercel origin
- `STAFF_JWT_SECRET` (Render generates one; keep it stable)

The pre-deploy step runs versioned SQL migrations and creates the configured
restaurant/branch without inserting demo catalog or order data. After the
first successful deployment, verify `https://<engine-host>/ready` and create
the initial owner from the Render Shell using `pnpm bootstrap:manager`.

On the first production start, the engine applies its migrations and imports
the legacy catalog once (15 categories, 112 items, 3 showcase slides, and the
verified image files). The importer records a completion marker in PostgreSQL;
later starts use that marker and do not contact the old CMS. The same importer
supports a read-only local preview with `pnpm db:import-cms --dry-run`.

The engine needs no Strapi credentials or Cloudinary credentials during normal
operation. Menu images uploaded through the admin are stored in PostgreSQL.

## Deploy the frontend

Import the frontend repository into Vercel with the Vite project root, build
command `npm run build`, and output directory `dist`. Set these production
build-time values:

| Variable | Value |
| --- | --- |
| `VITE_OPERATIONS_API_URL` | `https://<engine-host>/api/v1` |
| `VITE_MENU_RESTAURANT_ID` | The same UUID as engine `STAFF_RESTAURANT_ID` |

The application has production URL fallbacks, but explicitly configuring the
engine URL and restaurant UUID avoids accidental mismatches. These values are
public; never put database URLs, staff passwords, JWT secrets, import tokens,
or Daraja credentials in `VITE_*` variables.

## Go-live checks

1. Confirm the engine `/ready` check succeeds and the Vercel origin is in
   `CORS_ORIGINS`.
2. Confirm `GET /api/v1/menu?restaurantId=<UUID>` returns the imported,
   published catalog and that its images load from the engine `/media` route.
3. Sign in at `/staff/login` with the owner account and check the admin
   catalog, showcase, staff, and order screens.
4. Place a test order and confirm the engine uses database prices and the
   staff/kitchen screens receive it.
5. Configure and test Daraja only when production credentials and the public
   callback URL are ready:
   `https://<engine-host>/api/v1/payments/daraja/callback`.
