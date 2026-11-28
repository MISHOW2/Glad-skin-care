# Glad Skincare

## Run the API
    cd server
    npm install
    npm run dev

Set `DATABASE_URL` in `server/.env` to the PostgreSQL connection string before starting the API. Keep this file private; it is ignored by Git. The API checks the connection on startup and listens on `http://localhost:3000`.

The database must have the `products`, `delivery_options`, `orders`, and `order_items` tables. Product and delivery rows marked `active` are served by the API. Products use the `image_url` column; descriptions and ingredient lists remain in `client/src/data/productPresentation.js`.

Before deploying an existing database, apply `server/migrations/002-order-reference.sql` to add unique `GZA` references and backfill existing orders. New references start with seven random digits and grow by a digit when that range is full.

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
Persistent order database, Paystack payments, and order confirmation emails.
