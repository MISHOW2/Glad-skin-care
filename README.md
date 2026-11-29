# Glad Skincare

## Run the API
    cd server
    npm install
    npm run dev

Set `DATABASE_URL` in `server/.env` to the PostgreSQL connection string before starting the API. Keep this file private; it is ignored by Git. The API checks the connection on startup and listens on `http://localhost:3000`.

Copy `server/.env.example` to `server/.env` and set the database and PayFast values. The PayFast sandbox uses `PAYFAST_MERCHANT_ID` and `PAYFAST_MERCHANT_KEY` in `KEY=value` format (not colon-separated entries); the existing `Merchant_id`, `Merchant_key`, and `Sandbox_url` names are also supported. The sandbox process and validation URLs are prefilled. If a passphrase is configured in PayFast, set `PAYFAST_PASSPHRASE` too. Keep credentials private and never commit or share them.

`PAYFAST_NOTIFY_URL` is optional for sandbox checkout. Without it, checkout still redirects to PayFast, but orders remain pending because the app cannot receive payment notifications. To confirm sandbox payments automatically, set it to the public API URL ending in `/api/payments/payfast/itn`; PayFast must be able to reach it. `PAYFAST_RETURN_URL` and `PAYFAST_CANCEL_URL` can be set explicitly; if omitted, the API derives them from `CLIENT_URL`. The browser return is not proof of payment: the order remains pending until a signed, server-validated PayFast ITN arrives.

Set `CLIENT_URL` to the public storefront URL when deploying. Customer confirmation emails use it for product images and the order-tracking link; the Glad Skincare logo is served from Cloudinary.

The database must have the `products`, `delivery_options`, `orders`, and `order_items` tables. Product and delivery rows marked `active` are served by the API. Products use the `image_url` column; descriptions and ingredient lists remain in `client/src/data/productPresentation.js`.

Before deploying an existing database, apply `server/migrations/002-order-reference.sql` and `server/migrations/003-payfast-payment.sql` in order. These add unique `GZA` and PayFast references, backfill existing orders, and add the nullable `paid_at` timestamp. New references start with seven random digits and grow by a digit when that range is full.

To send payment confirmation emails, configure the SMTP settings and `OWNER_EMAIL` in `server/.env`. Customer and owner emails are sent after the first verified successful payment; email delivery failures are logged and do not change the paid order status.

For Gmail SMTP, use a Google App Password (with 2-Step Verification enabled) as `SMTP_PASSWORD`. Set `MAIL_FROM` to the authenticated Gmail address or a verified Gmail send-as alias. Run `npm run smtp:verify` from `server` to check the connection and authentication without sending an email.

## Run the front end
    cd client
    npm install
    npm run dev

The client uses `http://localhost:3000/api` by default. Set `VITE_API_URL` to the API base URL (including `/api`) when deploying.

## Placeholders to confirm with the customer
- Product prices, sizes, images, and delivery options: PostgreSQL
- Product descriptions and ingredient lists: `client/src/data/productPresentation.js`
- Free delivery rule and discount codes (not built yet)
- About and Contact text, social links
- Real product photos (current images are cropped from the mockups)

## Not built yet
Live PayFast account configuration.
