# Amazon Clone (frontend)

An Amazon.in-style store built with React 19, Vite and react-router. Accounts, cart, wish list, orders and reviews are stored by the API in `../../Backend`. The product catalogue shown on pages is a static file (`src/data/products.js`).

## Run it
1. Start MongoDB and the API first (see `../../Backend/README.md`; the API must listen on port 4000).
2. Then, here:
```
npm install
npm run dev      # http://localhost:5173 (Vite picks the next free port); /api is proxied to http://localhost:4000
npm test         # Vitest + React Testing Library, using a fake of the API
npm run lint
npm run build
```

## Notes
- Without the API running, pages and products still show, but sign-in, cart, wish list, orders and reviews will show "We can't reach the server".
- No payment is taken; checkout only records the chosen method.
- Docs: `../../docs/` (ARCHITECTURE, DECISIONS, WORKLOG).
