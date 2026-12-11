# Amazon Clone

An Amazon.in-style online store built as a learning project. React frontend, Express + MongoDB API.

**Live demo:** [https://amazon-clone-silk-nu.vercel.app](https://amazon-clone-silk-nu.vercel.app)
(frontend on Vercel; the API runs on Render's free tier, so the first request after a quiet period can take about 30 seconds.)

> Not affiliated with Amazon. No real payments are taken; checkout only records the chosen method.

## Features
- Browse and search 65 products (phones, laptops, tablets, accessories, groceries and more), with a Grocery page with an 18-category tree and filters, a cart sidebar, a Coupons page with working filters (sample coupons are applied at checkout until 31 Jan 2027, once per product per shopper), an Amazon Pay hub page (display only) and a Customer Service page with your orders and searchable help topics; product pages with a buy box and "frequently bought together"
- Register, sign in and sign out (password hashed with argon2, session in an httpOnly cookie)
- Cart, wish list and "Buy now" stored on the server per user
- Checkout that creates an order; the server prices it from its own data and reduces stock atomically
- Order history and order detail pages
- Product reviews (one per person per product)

## Tech stack
| Part | Tools |
|---|---|
| Frontend | React 19, Vite 8, react-router-dom 7, plain CSS |
| Backend | Node.js, Express 5, Mongoose 9, zod, argon2, jsonwebtoken, helmet, cors, express-rate-limit |
| Database | MongoDB |
| Tests | Vitest, React Testing Library, supertest, mongodb-memory-server |
| Lint | ESLint 10 (both sides) |

## How it fits together
```mermaid
flowchart LR
  B[Browser: React app] -->|/api, same-origin cookie| V[Vite dev proxy :5173]
  V --> A[Express API :4000]
  A --> M[(MongoDB)]
```
The product catalogue shown on pages is a static file in the frontend; the API stores users, carts, wish lists, orders and reviews. More detail in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Folder layout
```
Backend/                 Express + MongoDB API (see Backend/README.md)
Frontend/Amazon-Clone/   React app (see its README.md)
docs/                    ARCHITECTURE, DECISIONS (why choices were made), WORKLOG
CLAUDE.md                Working rules for this repo
```

## Run it locally
You need Node.js (developed on v26) and MongoDB running locally.

**1. Backend** (in `Backend/`)
```bash
cp .env.example .env        # then fill in the values below. `npm run dev` and `npm run seed` read this file
npm install
npm run seed                # loads all 65 products
npm run dev                 # API on http://localhost:4000
```
`Backend/.env` values (`npm run dev` and `npm run seed` load it; a value set in the shell wins over the file, and `npm start` uses real environment variables only):

| Variable | Required | Example and notes |
|---|---|---|
| `MONGODB_URI` | yes | `mongodb://127.0.0.1:27017/amazon-clone` locally, the Atlas string in production |
| `JWT_SECRET` | yes | A random string of 32+ characters: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `CLIENT_ORIGIN` | yes | The exact URL the frontend runs on, for example `http://localhost:5173` |
| `PORT` | no | Default 4000 (the frontend's dev proxy expects 4000) |
| `TRUST_PROXY` | no | Default 0. Number of reverse proxies in front of the API (see "Deploying") |

To seed Atlas instead of the local database, put the string in the command: `MONGODB_URI='<Atlas string>' npm run seed`. Seeding needs only `MONGODB_URI`. Re-run it after the catalogue changes (products, coupons, categories).

**2. Frontend** (in `Frontend/Amazon-Clone/`)
```bash
npm install
npm run dev                 # http://localhost:5173
```
Open the URL Vite prints. Vite sends `/api` calls to port 4000, or to `VITE_API_PROXY` if you set it in `Frontend/Amazon-Clone/.env` (copy `.env.example`; optional, nothing else in the frontend uses env variables). If Vite picks another port because 5173 is busy, set `CLIENT_ORIGIN` to that port.

## Tests and lint
```bash
# in Backend/                  # in Frontend/Amazon-Clone/
npm test                       npm test
npm run lint                   npm run lint
                               npm run build
```
Backend tests use an in-memory MongoDB, so they never touch real data (the first run downloads a MongoDB binary).

## API overview
Auth, products, cart, wish list, orders and reviews are under `/api`. The full endpoint table is in [Backend/README.md](Backend/README.md). Every error has the same shape: `{ "error": { "code", "message" } }`.

## Security notes
- Secrets come from environment variables; `.env` is git-ignored and never committed.
- All request bodies are validated with zod; passwords use argon2; login timing is similar for unknown emails.
- helmet, a CORS allow-list with credentials and a 10 kb body limit are enabled; sign-in and register are rate limited (20 attempts per 15 minutes).

## Known limits
- Signed-out visitors can fill a cart (kept in the browser as product ids and quantities, DEC-052); checkout, wish list and reviews need an account.
- The shop loads the catalogue from the API and falls back to the bundled copy when the API cannot be reached (DEC-051). The seed script still reads the bundled file.
- Sample coupons end on 31 Jan 2027 (`COUPON_ENDS` in `src/data/products.js`) and work once per product per shopper. Two orders placed at the very same moment could both get a coupon (DEC-044).
- The Amazon Pay wallet is a demo: top-ups are free and instant (up to ₹10,000 each, ₹50,000 balance) and no real money moves (DEC-054). The other Amazon Pay tiles and the grayed-out filter groups are display only. UPI and card choices are only recorded; only the wallet is charged.
- Review averages on product pages do not change. "Verified Purchase" is decided by the server from the writer's orders, and the generated sample reviews carry no badge.
- Promo codes (WELCOME10, FESTIVE15, SAVE5) are entered at checkout: percent off the total after product coupons, capped, with a minimum order, an end date and one use per account (DEC-053). Re-run the seed on Atlas to create them.
- Orders can be cancelled (stock and coupon come back) but there are no returns, because the demo has no delivered state.
- MongoDB runs standalone (no transactions), so a server crash in the middle of placing an order could leave stock reduced without an order. This is documented in DEC-035.

## Deploying
The frontend and `/api` must share one origin, because the session cookie is `sameSite=lax` and the client calls `/api/...`. The frontend host forwards `/api/*` to the API (DEC-037). Example: MongoDB Atlas + Render + Vercel.

1. **Atlas:** create a cluster and a database user, allow the API host in Network Access, copy the connection string. Seed once from your machine, passing the string inline so it is not saved: `MONGODB_URI="<string>" npm run seed` (in `Backend/`).
2. **Render** (Web Service, root directory `Backend`, build `npm install`, start `npm start`). Environment variables:
   `MONGODB_URI`, a new `JWT_SECRET` (32+ characters), `CLIENT_ORIGIN` (your final Vercel URL), `NODE_ENV=production` (secure cookies) and `TRUST_PROXY=1`. Start at 1: it cannot be tricked by a fake `X-Forwarded-For`, at worst everyone shares one limit. Raise to 2 only if check 5 below shows that.
3. **Vercel** (root directory `Frontend/Amazon-Clone`). `Frontend/Amazon-Clone/vercel.json` already points at the deployed API; change the URL there if yours differs:
```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://<your-api>.onrender.com/api/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```
   On Netlify use `public/_redirects`: `/api/*  https://<your-api>.onrender.com/api/:splat  200`, plus `/*  /index.html  200`.
4. **Check on the live site before sharing:** register and sign in, reload (you stay signed in), add to cart, open `/orders` directly.
5. **Check the sign-in limit** (it allows 20 attempts per 15 minutes per IP; use a made-up email, never a real account):
   - From network A, send 21 wrong sign-ins to `https://<your-app>.vercel.app/api/auth/login`. The 21st must return 429.
   - From network B (for example your phone on mobile data), one sign-in must **not** return 429. If it does, the limit is shared by everyone: raise `TRUST_PROXY` to 2 and repeat.
   - Back on network A, send one more with the header `X-Forwarded-For: 1.2.3.4`. It must **still** return 429. If it succeeds, the value is too high: lower it.
   Platform behaviour for forwarded IPs is not fully documented (Vercel says it overwrites `X-Forwarded-For`; Render appends to it), so this test is the proof, not the number.
   Note that anyone who calls the Render URL directly skips Vercel and can fake the header. The limit is a speed bump, not a guarantee; passwords are protected by argon2 and validation too.

After any catalogue change (products, coupons, Grocery categories), merge to `main`, then re-run the seed against Atlas (step 1); otherwise the server and the site disagree on prices.

Free tiers have their own limits and terms (for example Render's free service sleeps when idle). Check them yourself.

## Docs
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): current design and diagrams
- [docs/DECISIONS.md](docs/DECISIONS.md): every technical choice, with alternatives
- [docs/WORKLOG.md](docs/WORKLOG.md): what was done in each task
