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

The additive migration preserves existing orders and payment-history columns. Its `payments` table keeps multiple provider attempts per order. `server/schema.sql` describes the complete schema for a new database.

PEP delivery options require a collection-store field at checkout. A suburb is required for every order. No estimated arrival dates are shown in order emails until delivery timing is confirmed. No admin routes, customer accounts, or tracking page are included.

Order email templates cover payment confirmation, payment failure, owner paid-order notices, shipped, and delivered notifications. Emails are recorded in `email_notifications`. Delivery is intentionally paused during testing because an HTTPS email provider has not been selected. When production is approved, choose a provider and configure its API URL/key plus the sender (`MAIL_FROM`), reply-to (`EMAIL_REPLY_TO`, optional; defaults to `MAIL_FROM`), and owner recipient (`OWNER_EMAIL`) in `server/.env`. SMTP is not used.

## Run the front end

```powershell
cd client
npm install
npm run dev
```

The client uses `http://localhost:3000/api` by default. Set `VITE_API_URL` to the API base URL (including `/api`) when deploying.

## Project data

- Products and delivery options are read from PostgreSQL.
- Product descriptions and ingredient lists are in `client/src/data/productPresentation.js`.
- About and Contact copy and social links remain to be confirmed.
