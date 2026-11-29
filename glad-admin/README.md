# Glad Skincare Admin

React (Vite) admin dashboard for orders, products, delivery options, and account settings.

## Run it

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Sample-data mode is opt-in during Vite development: set `VITE_USE_MOCK=true` in `.env` to use in-memory sample data. The default is `false`, and production builds always disable mock mode. Sample changes reset when the page is refreshed.

For API mode, set `VITE_API_URL` to the Express API base URL. The server defaults to `http://localhost:3000`, so the local API URL is `http://localhost:3000/api`.

The current server does not yet expose the admin API routes; those are being added separately.

The Settings page expects authenticated `GET /api/admin/settings`, `PUT /api/admin/settings/notification-email`, and `PUT /api/admin/settings/password` routes. The password endpoint must verify the current password and revoke other admin sessions. A blank notification email uses `OWNER_EMAIL` from `server/.env`.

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
