# Glad Skincare Admin

React (Vite) admin dashboard for orders, products, delivery options, and account settings.

## Run it

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Sample-data mode is opt-in during Vite development: set `VITE_USE_MOCK=true` in `.env` to use in-memory sample data. The default is `false`, and production builds always disable mock mode. Sample changes reset when the page is refreshed.

The admin uses the same-origin `/api/admin` path in development and production.
Vite proxies local development API requests to `http://localhost:3000`; the
production deployment routes `/api` to its API service. No live API hostname is
hardcoded in the browser app.

The admin app uses session cookies and restores the current session from `/auth/me`.
Every admin API call includes credentials; no bearer token or user data is stored in
`localStorage`.

## Create or reset an admin

After configuring `DATABASE_URL` and `ADMIN_URL` in `server/.env`, apply the additive
admin migration and run the interactive script from the server directory:

```powershell
psql $env:DATABASE_URL -f .\migrations\005-admin-auth.sql
psql $env:DATABASE_URL -f .\migrations\006-order-snapshots.sql
npm run admin:create
```

The script prompts for the admin email, name, and a hidden password. It accepts no
command-line password and revokes existing sessions when resetting an account.

The authenticated settings API provides `GET`/`PUT /api/admin/settings` and
`PUT /api/admin/settings/password`. The password endpoint verifies the current
password and revokes other admin sessions. A blank notification email uses
`OWNER_EMAIL` from `server/.env`.

The admin routes are now available for the dashboard, orders, products, delivery
options, and settings. For deployment, configure `ADMIN_URL` and `CLIENT_URL` as
exact origins. A same-origin reverse proxy or shared custom domain is preferred;
two separate `onrender.com` subdomains may not share cookies reliably. Truly
cross-site deployments require `ADMIN_COOKIE_SAME_SITE=none` and HTTPS, but
browser third-party-cookie restrictions can still block the session.

## Folder structure

```
src/
├── main.jsx · App.jsx          entry + routes
├── api/                        resource API modules and fetch wrapper
├── components/
│   ├── layout/                 AdminLayout, Sidebar, Topbar
│   └── ui/                     shared interface components
├── pages/                      Login, Dashboard, Orders, Products, Delivery, Settings
├── context/                    AuthContext, ToastContext
├── hooks/useAsync.js           loading / error / reload for API calls
├── constants/                  order statuses and navigation
├── utils/format.js             money (cents ⇄ rands) + date helpers
├── data/mockDb.js              sample data for opt-in mock mode
└── styles/                     design tokens and page styles
```

All prices are integer cents (ZAR). The admin app does not provide password reset or product creation.
