# Glad Skincare

## Run the API

```powershell
cd server
npm install
npm run dev
```

Copy `server/.env.example` to `server/.env`. Set `DATABASE_URL`, `CLIENT_URL`, and Paystack **test** credentials (`PAYSTACK_SECRET_KEY` must start with `sk_test_`). Keep `.env` private; it is ignored by Git. Checkout rejects live Paystack keys.

The API listens on `http://localhost:3000`. New orders and their items are written in one database transaction. Amounts are calculated server-side and stored as integer cents (ZAR). Paystack verification is performed by the API on the browser return; `POST /api/payments/webhook` accepts only the raw request body signed with `Paystack-Signature`. Configure `PAYSTACK_WEBHOOK_SECRET` from Paystack’s webhook signing secret when enabling webhooks. The deprecated `X-Paystack-Signature` is not accepted.

The checkout return page needs no public tunnel because the customer’s browser returns to `CLIENT_URL`. Paystack webhooks do require a publicly reachable HTTPS API URL. Orders remain pending until verification or a valid webhook confirms payment.

For an existing database, apply these migrations in order:

1. `server/migrations/002-order-reference.sql`
2. `server/migrations/003-payfast-payment.sql` (retained for databases that previously used PayFast)
3. `server/migrations/004-paystack-orders-and-emails.sql`

The additive Paystack migration preserves existing orders and payment-history columns. `server/schema.sql` describes the complete schema for a new database.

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
