# Amazon Clone: frontend

The React app of an Amazon.in-style store. It talks to the Express + MongoDB API in [`../../Backend`](../../Backend/README.md). For the whole project, see the [root README](../../README.md). Live demo: [amazon-clone-silk-nu.vercel.app](https://amazon-clone-silk-nu.vercel.app).

## Stack
React 19 · Vite 8 · react-router-dom 7 · plain CSS · Vitest + React Testing Library · ESLint 10

## Run it
1. Start MongoDB and the API first (see `../../Backend/README.md`). The API must listen on port 4000.
2. Then, in this folder:

```bash
npm install
npm run dev       # http://localhost:5173 (Vite picks the next free port if busy)
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server; `/api` is proxied to `http://localhost:4000` (`vite.config.js`) |
| `npm test` | Vitest + React Testing Library, using a fake of the API (`src/test/fakeApi.js`) |
| `npm run lint` | ESLint |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serves the production build locally |

Optional: copy `.env.example` to `.env` and set `VITE_API_PROXY` to send `/api` somewhere other than `http://localhost:4000` (for example the deployed API, for testing). It only affects the dev server; the browser bundle never reads it.

The browser only ever talks to the dev server, which forwards `/api` to the backend. That keeps the session cookie same-origin. If Vite starts on a port other than the one in the backend's `CLIENT_ORIGIN`, update that value.

## Pages
| Route | Page | Needs sign-in |
|---|---|---|
| `/` | Home | no |
| `/product/:id` | Product details, buy box, reviews | viewing no; add to cart, wish list and writing a review yes |
| `/search`, `/c/:slug` | Search results with sorting and filters (department, reviews, price, discount, coupons); category collections (`/c/grocery`, `/c/coupons` and similar redirect to their own page) | no |
| `/grocery` | Grocery & Gourmet Foods: category tree, tiles, banner, filters (category, reviews, price, discount, coupons) | no |
| `/coupons` | Products with a coupon and a filter sidebar; coupons are charged at checkout until they end, once per product per shopper | no |
| `/amazon-pay` | Amazon Pay wallet: balance, add money, statement (other tiles display only) | signed-in part |
| `/customer-service` | Your orders, help topics and search | signed-out view is limited |
| `/cart`, `/wishlist` | Cart and wish list | page opens (empty when signed out); *adding* items sends you to `/login` and back |
| `/login`, `/register` | Sign in and create account | no |
| `/account` | Hello page: orders, shopping list, default address | redirects to sign-in |
| `/addresses` | Saved delivery addresses | yes |
| `/checkout` | Checkout | yes |
| `/orders`, `/orders/:id` | Order history and detail | yes |

Routes are defined in `src/router.jsx`. Pages that depend on who is signed in wait for the server's answer first (`WaitForSession`); protected ones use `RequireAuth`.

## Folder layout
```
src/
  pages/        one file per route
  components/   shared UI (Navbar, ProductCard, BuyBox, Reviews, AuthForm, ...)
  store/        app state: context.js, StoreProvider.jsx, actions.js, selectors.js, useStore.js
  api/client.js fetch wrapper: 10 s timeout, same-origin cookie, one error type
  hooks/        usePageTitle, useRequireSignIn, useReturnPath
  utils/        formatPrice, formatDate, pricing, validate
  data/         bundled catalogue (fallback), navigation, payment options, generated sample reviews (not real feedback)
  test/         fakeApi.js (stubs fetch for tests)
  app.test.jsx  page-flow tests
```

## How state works
- The **server is the source of truth** for the user, cart, wish list, orders and reviews. Nothing about the user is kept in browser storage.
- `StoreProvider` holds `{ ready, problem, user, cart, wishlist, orders }` and exposes actions (`signIn`, `register`, `add`, `setQty`, `remove`, `wish`, `placeOrder`, `saveReview`, `signOut`).
- Every action calls the API and then updates state from the reply. A `401` signs the user out locally.
- There are no automatic retries; failures show a clear message and the user can try again.

## Notes
- Pages read products from the store: the server's catalogue (`GET /api/products`) when it loads, otherwise the bundled `src/data/products.js`. The backend seed script reuses that file, so it is also how you change the catalogue (then re-seed).
- Without the API running, pages and products still show, but sign-in, cart, wish list, orders and reviews show "We can't reach the server".
- Only the Amazon Pay balance is charged at checkout; other methods are only recorded.
- More detail: [`../../docs/ARCHITECTURE.md`](../../docs/ARCHITECTURE.md) and [`../../docs/DECISIONS.md`](../../docs/DECISIONS.md).
