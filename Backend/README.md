# Amazon Clone backend

Express + MongoDB API. The frontend uses it (in development through the Vite proxy on `/api`).

## Setup
1. Install and start MongoDB (local: `mongodb://127.0.0.1:27017`) or use a hosted one.
2. `cp .env.example .env` and fill in `MONGODB_URI`, `JWT_SECRET` (32+ characters) and `CLIENT_ORIGIN` (`PORT` and `TRUST_PROXY` are optional). `npm run dev` and `npm run seed` load this file (`node --env-file-if-exists=.env`); a variable set in the shell wins, and `npm start` reads only real environment variables. Never commit `.env`.
3. `npm install`. Set `TRUST_PROXY` only when deployed behind reverse proxies (see the root README, "Deploying").
4. `npm run seed` loads all 65 products, including each product's coupon and end date, and three sample promo codes (WELCOME10, FESTIVE15, SAVE5) (upsert: safe to run again after the catalogue changes). To seed a hosted database: `MONGODB_URI='<string>' npm run seed`. `npm run dev` starts the API (default port 4000; the frontend's dev proxy expects 4000).

`npm test` runs the tests against an in-memory MongoDB (the first run downloads a MongoDB binary). `npm run lint` runs ESLint.

## Endpoints
| Method and path | Auth | Purpose |
|---|---|---|
| `GET /api/health` | no | Liveness |
| `POST /api/auth/register` | no | `{name, email, password}` creates an account and signs in |
| `POST /api/auth/login` | no | `{email, password}` |
| `POST /api/auth/logout` | no | Clears the cookie |
| `GET /api/auth/me` | cookie | Current user |
| `GET /api/products?q=&category=&subcategory=` | no | List or search; `subcategory` is a Grocery category slug (40 characters at most) |
| `GET /api/products/:id` | no | One product |
| `GET /api/cart` | cookie | The user's cart `[{productId, qty}]` |
| `POST /api/cart/items` | cookie | `{items:[{productId, qty}]}` adds (quantities are capped at 10 or the stock) |
| `PUT /api/cart/items/:productId` | cookie | `{qty}` sets the quantity |
| `DELETE /api/cart/items/:productId` | cookie | Removes a product |
| `GET /api/addresses`, `POST /api/addresses`, `PUT /api/addresses/:id/default`, `DELETE /api/addresses/:id` | cookie | Saved delivery addresses (up to 10); each reply is the full list with `isDefault` |
| `GET /api/wishlist`, `PUT` / `DELETE /api/wishlist/:productId` | cookie | Wish list |
| `GET /api/coupons` | none | Promo codes that have not ended (code, percent, maxOff, minOrder, expires) |
| `POST /api/coupons/check` | cookie | `{code}`: what the code would take off the cart now, or the reason it cannot be used. Nothing is claimed |
| `GET /api/wallet`, `POST /api/wallet/topup` | cookie | Balance and the last 50 statement lines; `{amount}` whole rupees, 1 to 10,000 per top-up, balance at most 50,000. Free and instant (demo) |
| `POST /api/orders` | cookie | `{payment, address, couponCode?}` (`payment` may be `wallet`, which debits the whole total atomically and fails with `INSUFFICIENT_BALANCE`; cancelling a wallet order refunds it once): the server prices the order from its own cart and takes stock. A valid `couponCode` takes its percent (capped) off the total after product coupons, once per shopper; the order records `couponCode` and `codeOff`. A product's coupon is charged until it ends and once per shopper per product; each item records the price paid and `couponPercent` |
| `GET /api/orders`, `GET /api/orders/:id` | cookie | The user's own orders (each has `status`: `placed` or `cancelled`) |
| `POST /api/orders/:id/cancel` | cookie | Cancels the user's own order and puts the stock back once; cancelling again returns the same order |
| `GET /api/products/:productId/reviews` | no | Reviews written by users, each with `verified` (the writer had a not-cancelled order for the product) |
| `PUT /api/products/:productId/reviews` | cookie | `{stars, headline, body}`: one per person per product |

Errors: `{ "error": { "code", "message" } }`.
