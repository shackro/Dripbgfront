# Production deployment

## Vercel frontend

Import `shackro/Dripbgfront` as a Vercel project and set the project root to
the repository root. Vercel uses `vercel.json`, `npm run build`, and `dist`.
Set these variables for Production (and Preview only if using preview APIs):

| Variable | Value |
| --- | --- |
| `VITE_MENU_API_URL` | `https://<menu-api-service>.onrender.com/api/v1/menu` |
| `VITE_OPERATIONS_API_URL` | `https://<engine-service>.onrender.com/api/v1` |
| `VITE_STRAPI_URL` | The public Strapi origin |
| `VITE_MENU_RESTAURANT_ID` | The restaurant UUID used by the CMS and engine |

These are public build-time endpoints/identifiers, not credentials. Never set
database URLs, passwords, Strapi API tokens, Daraja secrets, or staff bootstrap
passwords as `VITE_*` variables.

## Render services

The frontend repository contains a Render Blueprint at `render.yaml` for the
FastAPI menu feed. Import the CMS blueprint from `shackro/dripbgcms` and the
engine blueprint from `shackro/dripengine`. Use separate PostgreSQL databases
for Strapi and the engine. A production CMS needs Cloudinary credentials
because Render's local filesystem is ephemeral.

The production frontend defaults to the live CMS and engine URLs when Vercel
variables are unset or still point to localhost. A localhost menu-feed URL is
ignored in production so the menu loads directly from the public Strapi API.
The backend, menu API, and CMS CORS configuration explicitly permits
`https://dripburger.vercel.app`; other origins still need exact allowlisting.

Deploy in this order:

1. **CMS:** set its PostgreSQL URL, CORS origins, and Cloudinary credentials.
   Keep the generated Strapi signing secrets stable across deploys.
2. **Menu API:** set the CMS origin, `MENU_RESTAURANT_ID`, and any private,
   read-only Strapi token. Set `MENU_API_CORS_ORIGINS` to the exact Vercel
   production origin.
3. **Engine:** set its separate PostgreSQL URL, the same restaurant UUID, a
   new default branch UUID, exact Vercel `CORS_ORIGINS`, and private
   `STAFF_ADMIN_*` bootstrap values. Set `CMS_API_URL` to the CMS `/api` URL.
   The Render pre-deploy command runs SQL migrations and creates the
   restaurant/branch without inserting demo menu or order data. After the
   first deploy, run `pnpm bootstrap:manager` once from the engine's Render
   Shell. Keep `STAFF_JWT_SECRET` stable; rotating it invalidates sessions and
   saved encrypted provider credentials.
4. **Frontend:** set the Vercel variables above to the deployed service URLs
   and redeploy so Vite embeds the production URLs.

Before accepting orders, verify the engine `/ready`, menu API `/healthz`, CMS
`/admin`, and frontend URL. Re-enter production Daraja credentials in the
manager page; never copy sandbox credentials into a live deployment. Add the
complete public callback route to Daraja:
`https://<engine-service>.onrender.com/api/v1/payments/daraja/callback`.
