# Glad Skincare

## Run the API
    cd server
    npm install
    npm run dev

The API listens on `http://localhost:3000`. Product and delivery data are served from `server/src/data/db.js`.

## Run the front end
    cd client
    npm install
    npm run dev

The client uses `http://localhost:3000/api` by default. Set `VITE_API_URL` to the API base URL (including `/api`) when deploying.

## Placeholders to confirm with the customer
- Product prices, sizes, descriptions, and ingredient lists: `server/src/data/db.js`
- Delivery options: `server/src/data/db.js`
- Free delivery rule and discount codes (not built yet)
- About and Contact text, social links
- Real product photos (current images are cropped from the mockups)

## Not built yet
Persistent order database, Paystack payments, and order confirmation emails.
