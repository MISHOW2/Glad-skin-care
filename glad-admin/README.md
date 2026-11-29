# Glad Skincare – Admin

React (Vite) admin dashboard for the Glad Skincare store: dashboard, orders, products, delivery options and settings.

## Run it

```bash
npm install
cp .env.example .env     # then edit if needed
npm run dev              # http://localhost:5174
```

**Sample-data mode (default):** `VITE_USE_MOCK=true` runs the whole admin with in-memory data, no backend needed.
Log in with `admin@gladskincare.co.za` / `glad1234`. Changes reset when you refresh.

**Real API mode:** set `VITE_USE_MOCK=false` and `VITE_API_URL` to your Express API (e.g. `http://localhost:5000/api`).

## Folder structure

```
src/
├── main.jsx · App.jsx          entry + routes
├── api/                        one file per resource; the ONLY place that talks to the backend
│   ├── client.js               fetch wrapper + mock switch
│   └── auth · products · orders · delivery · settings · dashboard
├── components/
│   ├── layout/                 AdminLayout (auth guard), Sidebar, Topbar
│   └── ui/                     Button, Field, Modal, Toggle, StatusBadge, Skeleton, EmptyState, Icon…
├── pages/                      one folder per screen (page + its private pieces)
│   ├── Login · Dashboard · Orders · Products · Delivery · Settings
├── context/                    AuthContext, ToastContext
├── hooks/useAsync.js           loading / error / reload for API calls
├── constants/                  order statuses, nav items
├── utils/format.js             money (cents ⇄ rands) + date helpers
├── data/mockDb.js              sample data for mock mode
└── styles/                     tokens (colours/fonts), base, ui, layout, pages
```

Rule of thumb: pages fetch data and compose components; components never call the API directly.
To restyle, start in `styles/tokens.css`.

## Backend endpoints the admin expects

You already have the first three. The rest need adding when you're ready (all prices in **cents**).

| Method | Path | Notes |
|---|---|---|
| GET | `/products`, `/products/:id` | exists |
| GET | `/delivery` | exists, but currently returns price as a `"99.00"` string. Admin expects cents (number) |
| POST | `/orders` | exists |
| POST | `/auth/login` | `{ email, password }` → `{ token, user }` |
| GET | `/orders`, `/orders/:id` | order needs `customer`, `address`, `items[]`, `payment`, `status`, `history[]`, `notes[]` (see `data/mockDb.js`) |
| PATCH | `/orders/:id/status` | `{ status }`: `new · packing · shipped · delivered · cancelled` |
| POST | `/orders/:id/notes` | `{ text }` |
| POST/PUT/PATCH | `/products`, `/products/:id` | create, update, `{ visible }` |
| PUT | `/delivery` | save the full list |
| GET/PUT | `/settings` | business details + notification email |
| GET | `/dashboard` | stats, sales series, best sellers, recent orders |

Your `createOrder` currently saves status `'pending'`. The admin's fulfilment statuses start at `new`, so set new orders to `'new'` (and add a `payment` object) when you extend it.

## Known gaps

- Image upload previews locally only; a real backend needs a multipart upload endpoint.
- "Print packing slip" uses the browser print dialog.
- Orders table scrolls sideways on phones (no separate card layout yet).
- Auth token lives in `localStorage` and is sent as a Bearer header. Your API must verify it.
