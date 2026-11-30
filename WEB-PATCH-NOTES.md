# Glad Skincare: client + admin hardening patch

## Before you deploy (important)
1. In BOTH `client/vercel.json` and `glad-admin/vercel.json`, replace `https://YOUR-API-DOMAIN`
   in the Content-Security-Policy with your real API origin (e.g. https://api.yourshop.co.za).
   If you leave it, the browser will block every API call and the site will look broken.
2. Deploy to a preview first and open the browser console. Any "Refused to ..." message means
   the CSP needs one more allowed origin.
3. Not on Vercel? Set the same headers in your host's config (Render, Netlify, Cloudflare...).
4. Overwrite the two server files in this zip (orderValidation.js + its test). They tighten the
   earlier patch: postal code must be 4 digits, province must be one of the 9 SA provinces
   (matches your checkout form exactly).

## Changed files
- client/vercel.json: CSP (form-action allows PayFast live + sandbox), HSTS, nosniff, referrer policy, frame protection
- client/src/api.js: 20s request timeout, safe handling of non-JSON/proxy errors, friendly 429 message
- client/src/pages/Checkout.jsx, RetryPayment.jsx: removed "sandbox" wording from customer-facing text
- glad-admin/vercel.json (new): strict CSP, no framing, noindex, no-referrer, HSTS
- glad-admin/index.html: robots noindex
- glad-admin/src/pages/Orders/OrderDetailPage.jsx: tracking link only rendered if it is an https URL
- server/src/services/orderValidation.js + test: stricter postal code and province checks

## Reviewed and looks good
- No dangerouslySetInnerHTML / innerHTML / eval anywhere; React escapes everything
- Cart stores only product ids + quantities (prices always come from the server)
- No secrets in client code; admin keeps no token or user data in browser storage (httpOnly cookie)
- Admin mock data is dev-only and is not in the production bundle (mock password not found in dist)
- Admin routes are guarded in the UI and enforced on the server
- External links use rel=noreferrer

## Still to do before launch
- Replace placeholder copy on About and Contact pages (they still show "[Customer's ... goes here]")
- Add Privacy Policy (POPIA), Terms & Conditions, Returns/Refund policy, and seller details
  (business name, address, contact, registration no.) and link them in the footer
- Cookie/consent notice if you add analytics or marketing scripts
- Host client, admin and API under the SAME parent domain (shop.x.co.za / admin.x.co.za / api.x.co.za)
  so the admin session cookie works with SameSite=lax; avoid separate *.onrender.com / *.vercel.app domains
- Admin: MFA, and paging for the orders list (server now returns the latest 100 per request)
- Build was NOT run here: the node_modules in the zip are Windows binaries and won't run in my sandbox.
  Run `npm run build` in client/ and glad-admin/ and click through checkout + admin once.
