# Amazon Clone

An Amazon.in-style online store built as a learning project. React frontend, Express + MongoDB API.

> Not affiliated with Amazon. No real payments are taken; checkout only records the chosen method.

## Features
- Browse, search and filter 16 products; product pages with a buy box and "frequently bought together"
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
cp .env.example .env        # then fill in the values below
npm install
npm run seed                # loads the 16 products
npm run dev                 # API on http://localhost:4000
```
`.env` values:
- `MONGODB_URI`: for example `mongodb://127.0.0.1:27017/amazon-clone`
- `JWT_SECRET`: a random string of 32+ characters
- `CLIENT_ORIGIN`: the exact URL the frontend runs on, for example `http://localhost:5173`

**2. Frontend** (in `Frontend/Amazon-Clone/`)
```bash
npm install
npm run dev                 # http://localhost:5173
```
Open the URL Vite prints. Vite sends `/api` calls to port 4000. If Vite picks another port because 5173 is busy, set `CLIENT_ORIGIN` to that port.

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
- Signed-out users must sign in to use the cart, wish list and reviews (no guest cart).
- The catalogue is not loaded from the API.
- Review averages on product pages do not change, and "verified purchase" is not checked.
- MongoDB runs standalone (no transactions), so a server crash in the middle of placing an order could leave stock reduced without an order. This is documented in DEC-035.

## Docs
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): current design and diagrams
- [docs/DECISIONS.md](docs/DECISIONS.md): every technical choice, with alternatives
- [docs/WORKLOG.md](docs/WORKLOG.md): what was done in each task
