# Glad Skincare: server security patch

## 1. Install (do this first, server.js imports these)
    cd server
    npm install helmet express-rate-limit
    npm uninstall nodemon && npm install -D nodemon

## 2. Run the new migration on your database
    psql "$DATABASE_URL" -f migrations/007-admin-audit-log.sql
(schema.sql already includes the table for fresh databases.)

## 3. Env changes (see .env.example)
- PAYFAST_MODE=sandbox (default) or live. URLs are picked from the mode.
- PAYFAST_PROCESS_URL / PAYFAST_VALIDATE_URL / Merchant_id / Merchant_key / Sandbox_url are no longer needed.
- Production: NODE_ENV=production, DATABASE_SSL=true, HTTPS CLIENT_URL / ADMIN_URL / PAYFAST_NOTIFY_URL, PAYFAST_PASSPHRASE required.
- Server refuses to start in production if any of those are missing or not https.

## 4. What changed
- helmet security headers, x-powered-by off, Cache-Control: no-store on admin/orders/payments
- Rate limits: 200/min on /api, 10 per 15 min on checkout and payment retry. The PayFast ITN route is NOT limited.
- JSON body limit 50kb; bad JSON / oversized bodies return 400/413 instead of 500
- Checkout validation (orderValidation.js): email, phone, postal code, max lengths, control characters, max 50 items
- Public 503 no longer leaks env var names (logged server-side instead)
- PayFast: live mode is now possible but only with PAYFAST_MODE=live + NODE_ENV=production + passphrase
- Admin login limited per IP (5) AND per account (10) per 15 minutes
- Admin audit log table + logging for login, logout, order status, products, delivery, settings, password
- Admin orders list now returns max 100 per request (?limit=&offset=, max 200). The admin UI only shows the latest 100 until paging is added.
- DB: SSL option, pool limits, statement timeout, idle-client error handler
- Graceful shutdown (SIGTERM/SIGINT), unhandled rejection logging
- package.json main fixed; admin payment label follows PAYFAST_MODE
- Tests: orderValidation.test.js, loginRateLimit.test.js (24/24 pass with the existing suite)

## 5. NOT done yet (still on your list)
- Admin MFA (TOTP) and roles
- Refund flow for payments that arrive on cancelled orders
- Remove Paystack leftovers (paystack_reference, authorization_url, migration 004 name)
- Expire stale pending orders; stock tracking
- Optional: PayFast source-IP check on ITN
- Review of client/ and glad-admin/ (XSS, token storage, CSP, admin UI paging)
- Run `npm audit`, set up DB backups, privacy policy + POPIA retention plan
- server.js was syntax-checked but not run here (helmet / express-rate-limit not installed in my sandbox). Smoke-test after installing.
