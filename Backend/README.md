# Amazon Clone backend

Express + MongoDB API. The frontend uses it (in development through the Vite proxy on `/api`).

## Setup
1. Install and start MongoDB (local: `mongodb://127.0.0.1:27017`) or use a hosted one.
2. `cp .env.example .env` and fill in `MONGODB_URI`, `JWT_SECRET` (32+ characters) and `CLIENT_ORIGIN`. Never commit `.env`.
3. `npm install`. Set `TRUST_PROXY` only when deployed behind reverse proxies (see the root README, "Deploying").
4. `npm run seed` loads the 43 products (upsert: safe to run again after the catalogue grows). `npm run dev` starts the API (default port 4000; the frontend's dev proxy expects 4000).

`npm test` runs the tests against an in-memory MongoDB (the first run downloads a MongoDB binary). `npm run lint` runs ESLint.

## Endpoints
| Method and path | Auth | Purpose |
|---|---|---|
| `GET /api/health` | no | Liveness |
| `POST /api/auth/register` | no | `{name, email, password}` creates an account and signs in |
| `POST /api/auth/login` | no | `{email, password}` |
| `POST /api/auth/logout` | no | Clears the cookie |
| `GET /api/auth/me` | cookie | Current user |
| `GET /api/products?q=&category=` | no | List or search |
| `GET /api/products/:id` | no | One product |
| `GET /api/cart` | cookie | The user's cart `[{productId, qty}]` |
| `POST /api/cart/items` | cookie | `{items:[{productId, qty}]}` adds (quantities are capped at 10 or the stock) |
| `PUT /api/cart/items/:productId` | cookie | `{qty}` sets the quantity |
| `DELETE /api/cart/items/:productId` | cookie | Removes a product |
| `GET /api/wishlist`, `PUT` / `DELETE /api/wishlist/:productId` | cookie | Wish list |
| `POST /api/orders` | cookie | `{payment, address}`: the server prices the order from its own cart and takes stock |
| `GET /api/orders`, `GET /api/orders/:id` | cookie | The user's own orders |
| `GET /api/products/:productId/reviews` | no | Reviews written by users |
| `PUT /api/products/:productId/reviews` | cookie | `{stars, headline, body}`: one per person per product |

Errors: `{ "error": { "code", "message" } }`.
