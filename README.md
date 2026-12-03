# Glad Skincare

## Run the API

```powershell
cd server
npm install
npm run dev
```

Copy `server/.env.example` to `server/.env`. Set `DATABASE_URL`, `CLIENT_URL`, and your existing PayFast sandbox merchant ID, merchant key, and passphrase. Keep `.env` private; it is ignored by Git. Checkout only accepts PayFast's sandbox process URL (`https://sandbox.payfast.co.za/eng/process`).

The API listens on `http://localhost:3000`. New orders, items, and payment attempts are written in one database transaction. Amounts are calculated server-side and stored as integer cents (ZAR). The return page reads the saved payment status; only a signed PayFast ITN that PayFast also validates can change that status. The ITN route is `POST /api/payments/payfast/itn`.

PayFast must reach a public HTTPS notification URL to confirm a payment. Start the API, then run `npm run tunnel:webhook:proxy` in another `server` terminal. In a third terminal, run `cloudflared tunnel --url http://127.0.0.1:3100`. Set `PAYFAST_NOTIFY_URL` in `server/.env` to the tunnel URL ending in `/api/payments/payfast/itn`, then restart the API. The tunnel proxy exposes only this notification route; other API routes return 404. Keep all three processes running while testing. A Quick Tunnel URL changes when stopped. The customer return itself uses `CLIENT_URL` and does not need a tunnel.

For an existing database, apply these migrations in order:

1. `server/migrations/002-order-reference.sql`
2. `server/migrations/003-payfast-payment.sql` (retained for databases that previously used PayFast)
3. `server/migrations/004-paystack-orders-and-emails.sql`
4. `server/migrations/005-admin-auth.sql`
5. `server/migrations/006-order-snapshots.sql`
6. `server/migrations/007-admin-audit-log.sql`
7. `server/migrations/008-seed-catalog.sql`

The additive migration preserves existing orders and payment-history columns. Its `payments` table keeps multiple provider attempts per order. `server/schema.sql` describes the complete schema for a new database.

PEP delivery options require a collection-store field at checkout. A suburb is required for every order. No estimated arrival dates are shown in order emails until delivery timing is confirmed. No admin routes, customer accounts, or tracking page are included.

Order email templates cover payment confirmation, payment failure, owner paid-order notices, shipped, and delivered notifications. Emails are recorded in `email_notifications`. Delivery is intentionally paused during testing because an HTTPS email provider has not been selected. When production is approved, choose a provider and configure its API URL/key plus the sender (`MAIL_FROM`), reply-to (`EMAIL_REPLY_TO`, optional; defaults to `MAIL_FROM`), and owner recipient (`OWNER_EMAIL`) in `server/.env`. SMTP is not used.

## Run the front end

```powershell
cd client
npm install
npm run dev
```

The browser uses the same-origin `/api` path in development and production.
Vite proxies local development API requests to `http://localhost:3000`; the
production deployment routes `/api` to its API service. No live API hostname is
hardcoded in the browser app.

## Deploy the services to Vercel

Create a Vercel project with the repository root as its root directory. The root
`vercel.json` builds the storefront (`/`), admin dashboard (`/admin`), and API
(`/api`) as separate services on one deployment. The API routes are public;
admin access is still protected by the admin login. No service bindings are
needed because both browser apps call the API through `/api`.

Configure these API environment variables in Vercel:

- `DATABASE_URL` and `DATABASE_SSL=true` when required by your PostgreSQL provider
- `CLIENT_URL` and `ADMIN_URL` both set to
  your production origin (for example, `https://<your-domain>`)
- `PAYFAST_MODE=sandbox`, `PAYFAST_MERCHANT_ID`, `PAYFAST_MERCHANT_KEY`,
  `PAYFAST_PASSPHRASE`, and `PAYFAST_NOTIFY_URL` set to
  `https://<your-domain>/api/payments/payfast/itn`

Vercel supplies `NODE_ENV=production`. The storefront and admin use same-origin
API paths by default. Apply the database schema and create an admin account
before testing checkout or the admin dashboard. Keep credentials in Vercel's
server environment settings, not in frontend variables.

## Project data

- Products and delivery options are read from PostgreSQL.
- Product descriptions and ingredient lists are in `client/src/data/productPresentation.js`.
- About and Contact copy and social links remain to be confirmed.
