# Worklog

Newest first. One entry per task.

---

## [2026-12-12] TASK-027 — Filter sidebar with divider lines

### Summary
The sidebar on Grocery, Search and Coupons now has a thin line between groups, a vertical line beside the results, and more even spacing. CSS only (`App.css`, the `.filters` and `.cat-tree` rules). Tests (98) and lint pass.

### What was done
- Each group (category list, reviews, price, discount, department, the grayed-out groups) is a block with a bottom border; the first has no top padding and the last has no line.
- `.filters` has a right border and stretches to the height of the results; both go away on phones, where the panel opens from "Show filters".
- 10px between options, 16px radio and checkbox boxes in the shop's teal, the category list wraps long names without crowding.
- Checked in a browser at 1280px (Grocery, Search) and 390px (Grocery).

### How it was done
```mermaid
flowchart TD
  F[.filters sidebar] --> G1[Category list]
  F --> G2[Customer Reviews]
  F --> G3[Price]
  F --> G4[Other groups]
  G1 -. line .- G2
  G2 -. line .- G3
  G3 -. line .- G4
  F -->|right border| R[Results]
```

### Risks
- The grayed-out groups on the Coupons page are still not connected to product data (DEC-040 style placeholder).

---

## [2026-12-12] TASK-026 — Phone header and account menu

### Summary
The phone header is two tidy rows and the account link opens in one tap. Frontend tests (98) pass; lint clean.

### What was done
- `App.css`: phone header rules in the 760px block, a 360px rule, and the account menu hover rules inside `@media (hover: hover)`.
- `components/Navbar.jsx`: `NavItem` takes a `className`; "Returns & Orders" gets `orders` so phones can hide it.
- Audit: 15 pages at 390 and 360px on the live site had no sideways overflow.
- DEC-055.

### How it was done
```mermaid
flowchart TD
  A[Header at 760px or less] --> R1[Row 1: logo, account, cart]
  A --> R2[Row 2: search]
  A --> R3[Row 3: Deliver to]
  T[Tap Account] --> H{Device has hover?}
  H -->|yes| M[Menu opens on hover or focus]
  H -->|no| L[Link opens at once]
```

### Risks
- Not tried on a physical phone. "Something else" the owner mentioned was not specified.

---

## [2026-12-12] TASK-025 — Amazon Pay wallet

### Summary
A real (demo) wallet: add money, pay for an order from the balance, get a refund on cancel, and see a statement. Backend 88 tests pass (17 new); frontend 98 (4 new); lint and build clean.

### What was done
- Backend: `models/WalletTxn.js`, `User.balance`, `wallet.js` (atomic `addMoney`, `debit`, `credit`, `refund`), `routes/wallet.js`, `rules.js` (`wallet` payment, caps), `pricing.js: orderTotal`, `routes/orders.js` (debit before saving, credit back on failure, refund on cancel).
- Frontend: `pages/AmazonPay.jsx` (balance, Add money, statement), `pages/Checkout.jsx` (wallet option, controlled payment choice), `store/actions.js` (`topUp`, wallet loaded with the account and refreshed after a wallet order or its cancel), `data/payments.js`, fake API.
- DEC-054. READMEs and ARCHITECTURE updated.

### How it was done
```mermaid
sequenceDiagram
  participant B as Browser
  participant S as API
  participant DB as MongoDB
  B->>S: POST /orders {payment: wallet}
  S->>DB: take stock, claim code
  S->>DB: debit if balance >= total (atomic)
  alt not enough
    S-->>B: 400 INSUFFICIENT_BALANCE, stock and cart restored
  else debited
    S->>DB: create order
    S->>DB: statement line (debit)
    S-->>B: 201 order
  end
  B->>S: POST /orders/:id/cancel
  S->>DB: flip status (once)
  S->>DB: give stock back, credit total, statement line (refund)
```

### Risks
- No transactions: a crash between debit and order save needs a manual fix.
- Atlas needs no re-seed for the wallet (the balance appears on first use).

---

## [2026-12-12] TASK-024 — Promo codes

### Summary
Shoppers can enter a promo code at checkout. The server checks it, applies it after product coupons and records it on the order. Backend 71 tests pass (12 new); frontend 94 (3 new); lint and build clean.

### What was done
- Backend: `models/Coupon.js`, `pricing.js` (shared `couponsUsed`, `priceLines`, `checkCode`), `routes/coupons.js`, `rules.js: codeOff`, `routes/orders.js` (claim, release, free on cancel), `models/Order.js` (`couponCode`, `codeOff`), `scripts/seed.js` (3 sample codes), `app.js`.
- Frontend: `components/PromoCode.jsx` (Checkout), `components/PromoCodes.jsx` (Coupons page), `actions.checkCode`, `orderTotal` subtracts `codeOff`, OrderDetail shows the code line, fake API supports it.
- DEC-053. Backend README, ARCHITECTURE and README updated.

### How it was done
```mermaid
sequenceDiagram
  participant B as Browser
  participant S as API
  participant DB as MongoDB
  B->>S: POST /coupons/check {code}
  S->>DB: cart, products, used coupons
  S-->>B: off, payable (nothing claimed)
  B->>S: POST /orders {couponCode}
  S->>DB: take stock
  S->>DB: claim code (usedBy not contains user)
  alt already used
    S-->>B: 400 and stock and cart restored
  else claimed
    S->>DB: create order with codeOff
    S-->>B: 201 order
  end
```

### Risks
- A crash between claim and order leaves the code used without an order.
- Atlas must be re-seeded to get the codes.

---

## [2026-12-12] TASK-023 — Guest cart

### Summary
Signed-out visitors can fill a cart that stays in the browser. It moves into the account on sign-in. Frontend 91 tests pass (11 new); lint and build clean.

### What was done
- `store/guestCart.js` (new): read, write, clean, add and change quantity, using ids and quantities only.
- `store/actions.js`: `add`, `setQty`, `remove` pick guest or server after the first sign-in check; `mergeGuestCart` runs in `startSession`; `boot` loads the browser cart. `createActions` now keeps the latest state itself (`sync`), which replaced a ref in `StoreProvider.jsx` that the React lint rules rejected.
- `BuyBox`, `ProductCard`, `FrequentlyBought`: cart buttons no longer need sign-in. `Cart` shows "Sign in to check out. Your cart is kept."
- `test/fakeApi.js`: `addUser`. Tests updated where a guest used to be redirected.
- DEC-052.

### How it was done
```mermaid
flowchart TD
  A[Add to cart] --> K{First sign-in check done?}
  K -->|wait| K
  K -->|yes| U{Signed in?}
  U -->|yes| S[POST /api/cart/items]
  U -->|no| G[guestCart.js then localStorage]
  L[Sign in or register] --> M[mergeGuestCart: POST items]
  M -->|ok| C[clear browser copy]
  M -->|failed| R[keep copy and show message]
```

### Risks
- Quantities and stock are checked again by the server at merge and at checkout.
- Storage can be disabled; the cart then lasts until the page closes.

---

## [2026-12-12] TASK-022 — Catalogue from the API

### Summary
The shop reads products, prices, stock and coupons from `GET /api/products` and falls back to the bundled file if that fails. Frontend 80 tests pass (4 new); backend 59; lint and build clean.

### What was done
- `store/context.js`, `store/actions.js` (`fetchCatalogue`, `isCatalogue`, refresh after order and cancel), `store/selectors.js` (`findProduct`).
- Pages and components moved to the store: Home, Product, Search, Grocery, Collection, Coupons, Orders, OrderDetail, CustomerService, Wishlist, Account, SideDrawer. `data/navigation.js` and `data/coupons.js` take the list.
- Coupons page handles "no active coupons". `Backend/src/routes/products.js`: list limit 500.
- `test/fakeApi.js` serves `GET /products`. Tests: server data wins, failure and bad reply fall back, refresh after cancel, no coupons.
- DEC-051.

### How it was done
```mermaid
flowchart LR
  B[(bundled products.js)] -->|initial state| S[Store: products]
  A[GET /api/products] -->|valid list| S
  A -.->|failed or invalid: keep bundled| S
  S --> P[Pages via findProduct and state.products]
  O[Order placed or cancelled] -->|fetch again| A
```

### Risks
- A stale bundled copy is visible until the API answers.
- The seed still reads the bundled file.

---

## [2026-12-12] TASK-021 — Mobile layout pass

### Summary
All 13 main pages now fit a 390 px phone screen, and the filter sidebars collapse behind a button. Frontend 76 tests pass (1 new); lint and build clean; checked in a real browser. No backend change.

### What was done
- `components/FilterPanel.jsx` used by `pages/Search.jsx`, `pages/Grocery.jsx`, `pages/Coupons.jsx`.
- `App.css`: phone rules moved into one final block (this fixed the Amazon Pay and Customer Service overflow), Grocery menu scrolls, smaller tiles and banners.
- DEC-050.

### How it was done
```mermaid
flowchart LR
  M[Measure scrollWidth at 390 px on 13 pages] --> F{Overflow?}
  F -->|Customer Service 694, Pay 119, Grocery 37| C[Move phone CSS last, minmax 0 1fr, scrolling menu]
  C --> M2[Measure again: all 0]
  S[Long filter lists] --> P[FilterPanel: Show filters button under 800 px]
```

### Risks
- Only 390 px and the desktop sizes were measured.

---

## [2026-12-12] TASK-020 — Order cancellation and verified purchase

### Summary
Placed orders can be cancelled (stock and coupon come back), and reviews are marked "Verified Purchase" only for real buyers. Backend 59 tests pass (11 new); frontend 75 (3 new); lint and build clean.

### What was done
- Backend: `models/Order.js` (`status`, `cancelledAt`), `routes/orders.js` (`POST /:id/cancel`, status in the reply, coupon check ignores cancelled orders), `models/Review.js` (`verified`), `routes/reviews.js` (computes it, returns it), tests in `features.test.js`.
- Frontend: `store/actions.js` (`cancelOrder`; `run` accepts a function patch), `store/selectors.js`, `pages/OrderDetail.jsx`, `pages/Orders.jsx`, `components/Reviews.jsx`, `App.css`, `test/fakeApi.js` (copies orders, cancel route), tests.
- DEC-049; README, Backend README and ARCHITECTURE updated.

### How it was done
```mermaid
sequenceDiagram
  participant U as Shopper
  participant S as POST /api/orders/:id/cancel
  participant DB as MongoDB
  U->>S: Cancel (after confirming)
  S->>DB: findOneAndUpdate placed to cancelled (owner only)
  alt this call flipped it
    S->>DB: stock += qty for each item
  end
  S-->>U: order with status
  Note over S,DB: Reviews: saved with verified = has a not-cancelled order for the product
```

### Risks
- No transactions: a crash after the flip could leave stock unrestored (logged).
- A review keeps its badge if the order is cancelled later.

---

## [2026-12-12] TASK-019 — Search sorting and filters

### Summary
The search page can sort and filter results. Frontend 72 tests pass (5 new); lint and build clean. No backend change.

### What was done
- `pages/Search.jsx` (sort select, sidebar filters, clear), `utils/productFilter.js` (`sortProducts`), `data/filters.js` (shared price, discount and sort choices; moved out of `data/grocery.js`), `pages/Grocery.jsx` (import), `App.css`.
- Tests: sort function (price, rating ties, discount, unknown key, input unchanged) and the page (sorts, department, reviews, price, empty message, clear, reset on a new search).
- DEC-048.

### How it was done
```mermaid
flowchart LR
  Q[Search words] --> F[Matching products]
  F --> D[Department options]
  F --> P[filterProducts]
  S[Sidebar: department, reviews, price, discount, coupons] --> P
  P --> O[sortProducts]
  C[Sort select] --> O
  O --> G[Results grid]
```

### Risks
- Filters and sort are not in the URL.

---

## [2026-12-12] TASK-018 — "All" side menu and closable cart panel

### Summary
Clicking "All" opens a left drawer like the screenshots; the cart panel on the right can be closed and reopened. Frontend 67 tests pass (3 new); lint and build clean; checked in a real browser. No backend change.

### What was done
- `components/SideDrawer.jsx`, `data/drawer.js`, `components/Navbar.jsx` ("All" is now a button), `components/CartSidebar.jsx` (close X and cart tab), `App.css`.
- Tests: drawer content, expand, close on link, Escape and X; visitor and sign-out; cart close, stay closed across pages, reopen.
- DEC-047.

### How it was done
```mermaid
flowchart LR
  A[All button] --> D[SideDrawer]
  D -->|link, X, backdrop, Escape| C[closed]
  D --> S[Search by category]
  X[Cart panel X] --> T[Cart tab]
  T -->|click| P[Cart panel]
```

### Risks
- Entries without a page behind them are not shown (DEC-047).
- The closed state resets on reload.

---

## [2026-12-12] TASK-017 — Account menu, saved addresses and location window

### Summary
"Hello, name Account & Lists" now opens a menu; "Deliver to" shows the default saved address and opens a "Choose your location" window; `/account` is redesigned; `/addresses` manages saved addresses (new backend endpoints). Frontend 64 tests and backend 49 of 51 pass (the 2 failures are old product-count tests that only fail on the `frontend` branch); lint and build clean; checked in a real browser against the three screenshots.

### What was done
- Backend: `models/User.js`, `routes/addresses.js`, `rules.js` (`addressBody`), `routes/orders.js` (uses it), `app.js`, 8 new tests in `features.test.js`.
- Frontend: `AccountMenu`, `LocationModal`, `Navbar`, `Addresses`, `Account`, `Checkout` (pre-fill), `data/addressFields.js`, store (`addresses`, `pincode`, actions), selectors, `router.jsx`, `App.css`, `test/fakeApi.js`, 7 new page tests.
- Fixed a lint error in `vite.config.js` from TASK-016 (`process` was not defined).
- DEC-046; README, Backend README and ARCHITECTURE updated.

### How it was done
```mermaid
flowchart LR
  N[Navbar] --> A[AccountMenu: hover or focus]
  N --> D[Deliver to button] --> L[LocationModal]
  L -->|choose| P[PUT /api/addresses/:id/default]
  L -->|pincode| S[store.pincode, this visit only]
  AD[/addresses page/] -->|add, remove| API[(User.addresses)]
  P --> API
  API --> St[store.addresses] --> N
  St --> C[Checkout pre-fill]
```

### Risks
- A typed pincode is not saved.
- Two items from the screenshots are not built: the "Create a new list" tile and the Prime/other menu entries (there is nothing behind them).

---

## [2026-12-12] TASK-016 — Env files for backend and frontend

### Summary
Backend now actually reads `.env` in development; a local `Backend/.env` exists; frontend has an optional `.env.example`. Backend 44 tests, frontend 56 tests pass; lint and build clean.

### What was done
- `Backend/package.json`: `dev` and `seed` use `--env-file-if-exists=.env`.
- `Backend/.env` (git-ignored, local values only), `Backend/.env.example` (port fix, note).
- `Frontend/Amazon-Clone/vite.config.js` (`VITE_API_PROXY`) and `.env.example`.
- DEC-045; README notes.

### How it was done
```mermaid
flowchart LR
  E[Backend/.env] -->|node --env-file-if-exists| D[npm run dev / seed]
  S[Shell variables] -->|win over the file| D
  H[Render env vars] --> P[npm start]
  V[Frontend .env VITE_API_PROXY] --> X[vite.config.js proxy for /api]
```

### Risks
- `.env` must never be committed (git-ignored; checked).
- A local `MONGODB_URI` in `.env` means `npm run seed` seeds local unless you set the variable in the shell.

---

## [2026-12-12] TASK-015 — Coupon rule in one place, with an end date and one use per shopper

### Summary
Closes the two risks from TASK-014. Frontend 56 tests pass; backend 41 of 43 (the 2 failures are old product-count tests fixed on the `backend` branch); lint and build clean.

### What was done
- `data/products.js`: `coupon` and `couponEnds` per product. `models/Product.js`: the two fields. Seed copies them (no seed change needed).
- `rules.js`: `couponFor(product, used)` and `paidPrice(product, percent)`. `routes/orders.js`: `couponsUsed` from past orders.
- Frontend: `data/coupons.js`, `store/selectors.js` (`usedCoupons`, lines carry `off` and `pay`), `CartLine`, `Checkout`, `Product`, `Coupons`, `test/fakeApi.js`, `test/setup.js` (fixed clock), `vite.config.js`.
- Tests: ended coupon, second order, other shopper, cart and product page after use, catalogue fields. DEC-044.

### How it was done
```mermaid
flowchart LR
  C[(products.js coupon + couponEnds)] -->|npm run seed| DB[(MongoDB products)]
  C --> Shop[Shop prices]
  O[(Past orders: couponPercent > 0)] --> U[used set]
  DB --> S[POST /api/orders couponFor]
  U --> S
  O --> Shop
  S -->|price paid + couponPercent| O
```

### Risks
- Re-seed Atlas, or the server gives no coupons.
- Narrow race for two simultaneous orders; the shop sees only 50 orders.
- The end date is an assumption.

---

## [2026-12-12] TASK-014 — Coupons applied at checkout

### Summary
Coupon prices are now charged by the server and shown in the cart, checkout and orders. Frontend 53 tests pass; backend order tests pass (2 old hard-coded product-count tests fail on this branch only, see Risks); lint and build clean.

### What was done
- Backend: `rules.js` (`couponPercent`, `paidPrice`), `routes/orders.js`, `models/Order.js`, and tests in `features.test.js`.
- Frontend: `data/coupons.js`, `store/selectors.js`, `CartLine.jsx`, `Checkout.jsx`, `Product.jsx`, `OrderDetail.jsx`, `test/fakeApi.js`, `app.test.jsx`.
- DEC-043; README and ARCHITECTURE notes updated.

### How it was done
```mermaid
sequenceDiagram
  participant U as Shopper
  participant F as Frontend
  participant S as POST /api/orders
  participant DB as MongoDB
  U->>F: Cart shows couponPrice (same rule)
  U->>S: payment + address only
  S->>DB: take cart, load products
  S->>S: price = paidPrice(product)
  S->>DB: Order items: price paid + couponPercent
  S-->>F: order (price paid)
```

### Risks
- Two copies of the rule; tests pin both.
- The two failing backend product-count tests on the `frontend` branch exist because the `backend` branch holds their fix; merge it first.
- Commit the `Backend/` changes on `backend` and the rest on `frontend`.

---

## [2026-12-12] TASK-013 — Grocery page redesign

### Summary
Grocery is now its own page `/grocery` with a category tree, round tiles, a banner and working filters. Frontend 52 tests pass; lint and build clean. Backend test fix and Atlas re-seed still to do (see Risks).

### What was done
- `pages/Grocery.jsx`, `data/grocery.js`, `components/RadioGroup.jsx`, `components/DisabledFilters.jsx`; `Coupons.jsx` now reuses the last two.
- `utils/productFilter.js`: `subcategory` and `coupon` filters.
- `data/products.js`: 27 grocery `subcategory` values re-mapped to 18 category slugs.
- `Collection.jsx` redirects sections that have `to`; `SubTabs.jsx` and the tab data were removed; `router.jsx`, `navigation.js`, `App.css`.
- Tests: Grocery page (tree, filter, unknown category), `/c/grocery` and `/c/coupons` redirects.
- DEC-042; ARCHITECTURE and README updated.

### How it was done
```mermaid
flowchart LR
  N[Nav: Grocery] --> G[/grocery]
  O[/c/grocery] -->|redirect| G
  D[(products.js: 27 groceries)] --> F[filterProducts]
  S[Sidebar: category, reviews, price, discount, coupons] -->|state and ?type=| F
  F -->|filters on| R[Results grid]
  F -->|no filter| H[Rows per category]
  X[Disabled groups] -.->|not connected| S
```

### Risks
- Production needs `npm run seed` against Atlas (subcategory values changed).
- The backend test on the `backend` branch still expects the old subcategory split.
- Disabled filter groups are for looks only.

---

## [2026-12-12] TASK-012 — Coupons page with filter sidebar

### Summary
New `/coupons` page with a left filter sidebar. Frontend 51 tests pass (6 new); lint and build clean; checked in a real browser. No backend change.

### What was done
- `pages/Coupons.jsx`, `data/coupons.js`, `data/couponFilters.js`, `utils/productFilter.js`.
- `components/ProductCard.jsx`: optional `perk` slot above the price (used for the coupon line).
- `pages/Product.jsx`: a line saying coupons are not applied at checkout.
- `router.jsx`, `data/navigation.js` (Coupons links to `/coupons`), `App.css`.
- Tests: the filter function, the coupon rule, the page (count, filters, clear, disabled groups, nav link) and the product-page note.
- DEC-041; README and ARCHITECTURE updated.

### How it was done
```mermaid
flowchart LR
  N[Nav: Coupons] --> P[Coupons page]
  D[(products.js)] -->|couponPercent id%4 > 0| C[couponProducts]
  C --> F[filterProducts]
  S[Sidebar: department, reviews, price, discount] -->|state| F
  F --> G[Grid: You pay X with N% coupon]
  X[Checkout] -.->|ignores coupons| G
```

### Risks
- Coupon prices are not honoured at checkout (labelled on the page and on product pages).
- The disabled filter groups are for looks only.
- Sample coupon rule is an assumption (DEC-041).

---

## [2026-12-12] TASK-011 — Amazon Pay hub and Customer Service page

### Summary
Two new pages linked from the nav bar. Frontend 45 tests pass (4 new); lint and build clean; both pages checked in a real browser. No backend change.

### What was done
- **Amazon Pay:** `pages/AmazonPay.jsx`, `data/amazonPay.js`. Display only (DEC-040).
- **Customer Service:** `pages/CustomerService.jsx`, `data/help.js`. Uses the loaded orders; help topics expand in place and filter by the search box.
- `router.jsx` (two routes; Customer Service sits under `WaitForSession` so the greeting is right on first paint), `data/navigation.js` (`to` on two sections), `components/Navbar.jsx`, `App.css`.
- Tests: nav links, Amazon Pay notice, Customer Service orders with Load more and topic search, and the signed-out view.
- DEC-040; README and ARCHITECTURE updated.

### How it was done
```mermaid
flowchart TD
  N[Nav bar] -->|Amazon Pay| P[AmazonPay: tiles]
  P -->|click| M[status: not available in the demo]
  N -->|Customer Service| C[CustomerService]
  S[(store: user, orders)] --> C
  C --> L[latest order card]
  C --> T[Orders tab: 4 tiles + Load more]
  C --> H[help topics] -->|search box| F[filtered list]
```

### Risks
- Everything on Amazon Pay is a placeholder by design.
- The reference's "Refund complete" status has no data behind it, so it is not shown.
- Frontend-only change: the live site updates when `frontend` is merged to `main`; no re-seed is needed for this task.

---

## [2026-12-12] TASK-010 — Nav tabs, more devices, cart sidebar on every page

### Summary
Removed the Gift Cards and Prime tabs, added 22 phones, laptops and tablets, and made the cart sidebar appear on all shopping pages. Frontend 41 tests pass; backend 41 pass when combined with the backend branch's product filter; lint and build are clean.

### What was done
- `src/data/navigation.js`: removed two sections; Mobiles and Electronics include `Smartphones`.
- `src/data/products.js`: 22 items appended (ids 44-65).
- `src/App.jsx`, `components/CartSidebar.jsx`, `pages/Product.jsx`, `App.css`: the sidebar now lives in the shared layout; product page no longer wraps its own.
- `src/app.test.jsx`: 2 new tests (sidebar shown or hidden by page; no Gift Cards or Prime tab, smartphones on Mobiles).
- DEC-039; README and ARCHITECTURE updated.

### How it was done
```mermaid
flowchart LR
  A[App layout] --> P[.page flex row]
  P --> M[.page-main: Outlet]
  P --> S[CartSidebar]
  S -->|cart empty or /cart /checkout /login /register| H[renders nothing]
  S -->|otherwise| V[Subtotal, Go to Cart, items]
```

### Risks
- My first edits landed on the `backend` branch by mistake (the grocery commit lived on `frontend`). They were stashed and re-applied on `frontend`; the stash can be deleted.
- Re-seed Atlas after deploying, or adding a new device to the cart fails on the live site.
- Prices, and the choice to skip 9 more mobile accessories, are assumptions (DEC-039).

---

## [2026-12-12] TASK-009 — Grocery page with category tabs

### Summary
The Grocery nav link now opens a real page: 27 grocery items with tabs for six categories. Frontend 39 tests, backend 41 tests, both lints and the build pass. Checked in a real browser (tab highlighted, correct items). Not yet deployed (see Risks).

### What was done
- **Data:** 27 items appended to `src/data/products.js` (ids 17-43, category `Groceries`, `subcategory`). All 59 image URLs returned HTTP 200.
- **Frontend:** `groceryTabs` and the Grocery section in `src/data/navigation.js`; new `components/SubTabs.jsx`; `pages/Collection.jsx` reads `?type=`; styles in `App.css`.
- **Backend:** `subcategory` on `models/Product.js`; `?subcategory=` filter in `routes/products.js`.
- **Tests:** 2 new frontend tests (tabs and URL, unknown tab, sign-in required to add), 1 new backend test (filter, unknown and over-long value, operator injection); count checks now use `products.length`; the old "Grocery is empty" check moved to Coupons.
- DEC-038; README and ARCHITECTURE counts updated.

### How it was done
```mermaid
flowchart LR
  N[Nav: Grocery] --> C[Collection page /c/grocery]
  C -->|?type=slug| T[SubTabs]
  C --> L[navigation.js: Groceries list]
  L --> P[(products.js: 43 items)]
  P -->|npm run seed| M[(MongoDB)]
  M -->|GET /api/products?subcategory=| A[API]
```

### Risks
- Two existing catalogue tests (M.R.P. above price) failed on the first data version, so the data was fixed, not the tests.
- Production needs `npm run seed` against Atlas after deploy, or adding a grocery item to the cart will fail.
- Prices, subcategory grouping and warranty text are sample data (DEC-038).

---

## [2026-12-12] TASK-008 — Make the app deployable: trust-proxy setting and deploy guide

### Summary
Closed the gaps found when planning a deployment: the sign-in rate limit would have been shared by all users behind a proxy, and the same-origin requirement for the cookie had no written solution. Backend tests pass, lint clean. **Not deployed or tested on a live host.**

### What was done
- `TRUST_PROXY` setting (`Backend/src/config.js`, `src/app.js`, `.env.example`) and 3 tests.
- "Deploying" section in the root `README.md` (Atlas, Render, Vercel rewrite, checks to do after deploying, free-tier note).
- DEC-037; corrected stale lines in `docs/ARCHITECTURE.md` section 6.
- Follow-up (same day): recommended `TRUST_PROXY` starts at 1 (fail-safe) with a live test to raise it; blank `PORT=` or `TRUST_PROXY=` now means unset.
- Not done on purpose: a `vercel.json` (needs the real API URL), and the git author (your own git config).

### How it was done
```mermaid
flowchart LR
  U[Browser] -->|/api, one origin| V[Vercel rewrite]
  V -->|X-Forwarded-For| R[Render proxy]
  R --> A[Express: trust proxy = 2]
  A --> M[(MongoDB Atlas)]
```

### Risks
- The hop count and the cookie behaviour through the rewrite must be checked on the live site (DEC-037).
- Free tiers on Render, Vercel and Atlas have their own terms and limits; check them before relying on them.

---

## [2026-12-11] TASK-007 — ESLint for `Backend/`

### Summary
Closed the lint gap left by TASK-006. `npm run lint` now works in `Backend/` and is clean; the 36 backend tests still pass.

### What was done
- Installed dev dependencies `eslint`, `@eslint/js`, `globals` (owner-approved 2026-12-10; see DEC-030).
- Added `Backend/eslint.config.js` and the `lint` script in `Backend/package.json`.
- Lint found one issue: unused `next` in `errorHandler` (`src/middleware/errors.js`). It must stay for Express, so a single commented `eslint-disable-next-line` was added instead of loosening the rule.
- Updated DEC-030, `CLAUDE.md` and `Backend/README.md`.

### How it was done
```mermaid
flowchart LR
  A[npm install -D eslint, @eslint/js, globals] --> B[eslint.config.js + lint script]
  B --> C[npm run lint: 1 error]
  C --> D[targeted disable with reason]
  D --> E[lint clean, 36 tests pass]
```

### Risks
- The npm install printed a warning that `argon2`, `fsevents` and `mongodb-memory-server` have install scripts not covered by `allowScripts`. Tests and hashing still work; this is npm 11 notice only.

---

## [2026-12-10] TASK-006 — Server cart, wish list, orders, reviews; frontend connected to the API

### Summary
The backend now stores carts, wish lists, orders and reviews, and the frontend uses it for everything about the signed-in user. Browser storage and demo accounts are gone. Verified in automated tests and by driving the real stack (frontend, API, MongoDB) in a browser. **ESLint for `Backend/` was not installed** (see below).

### What was done
- **Backend:** models `Order`, `Review`; embedded `cart` and `wishlist` on `User`; routes `cart`, `wishlist`, `orders`, `reviews`; `src/cart.js`, `src/rules.js`. 25 new tests (36 in total).
- **Frontend:** `src/api/client.js`, `src/store/actions.js`, new `StoreProvider`, `useRequireSignIn`, `WaitForSession`; every component that used the old store was updated; Vite proxies `/api` to the backend.
- **Removed:** `localStorage` persistence, `sanitize`, the reducer and their 23 tests, `utils/storage.js`, `utils/ids.js`.
- **Tests:** frontend 37 (page flows now run against `src/test/fakeApi.js`), backend 36. All pass, repeated runs stable. Frontend lint and build are clean.

### How it was done
1. Planned and got approval (owner chose: user data via the API only, sign-in required for cart, stock reduced atomically).
2. Built the server features and tests first, then the frontend, then ran everything together.
3. Tests found two real bugs, both fixed in code: (a) pressing "Place order" twice at once made two orders, now the cart is claimed atomically (DEC-035); (b) a refused order dropped a sold-out item from the restored cart, now it is restored exactly.
4. End-to-end: curl through the Vite proxy against MongoDB 9.0.9, then a scripted browser run (sign-in redirect, wrong password, register, add to cart, reload, checkout, review, sign out). Test data was in throwaway databases, dropped afterwards; settings were passed inline so `.env` was not touched.

**Files changed (main ones)**
| File | Change | Reason |
|---|---|---|
| `Backend/src/routes/{cart,wishlist,orders,reviews}.js`, `src/cart.js`, `src/rules.js`, `src/models/{Order,Review,User}.js`, `src/app.js` | New / modified | Server features |
| `Backend/src/features.test.js` | New | 25 tests |
| `Frontend/Amazon-Clone/src/{api,store,hooks,components,pages,router.jsx,App.jsx}` | New / modified | Use the API |
| `Frontend/Amazon-Clone/src/test/fakeApi.js`, `src/app.test.jsx` | New / rewritten | Tests without a server |
| `Frontend/Amazon-Clone/vite.config.js` | Modified | `/api` proxy |
| `docs/*`, READMEs, `CLAUDE.md` | Modified | Documentation rules |

### Why it was done this way
- Decisions: DEC-032 to DEC-036 (and DEC-030 note on ESLint).

### Diagram
```mermaid
sequenceDiagram
    actor U as User
    participant F as Frontend
    participant B as Backend
    participant M as MongoDB
    U->>F: Place your order
    F->>B: POST /api/orders (address, payment)
    B->>M: claim cart (atomic)
    B->>M: read prices, take stock per item
    alt all items available
        B->>M: create order
        B-->>F: 201 order
        F-->>U: order page
    else not enough stock or error
        B->>M: put stock back, restore cart
        B-->>F: 409 reason
        F-->>U: message, form kept
    end
```

### Error handling & edge cases
| Case | Handling |
|---|---|
| Server unreachable | Banner; product browsing still works; no automatic retries |
| Session expired mid-use | Signed out locally with a clear message |
| Server refuses a change | Banner or field message; local data unchanged |
| Order double-submit, last unit contested, partial failure | One order; stock and cart restored (tested) |
| Two simultaneous cart edits | Version check and up to 3 retries, then 409 |
| Prices, titles, user names sent by a client | Ignored or rejected; the server uses its own |

### Security notes
- No secrets in code or git. `.env` untouched. Same cookie and CORS design as DEC-028.

### Tests
- Backend 36, frontend 37, all passing. Frontend lint and build clean.
- `npm audit` for the frontend could not run at the end (registry unreachable); the backend audit was clean earlier (0 vulnerabilities).

### Assumptions / open items / not done
- **Backend ESLint not installed** (owner approved it). `npm install` failed twice: the npm registry was unreachable from this machine (SSL connect error). Needs: `npm install -D eslint @eslint/js globals` in `Backend/`, a flat config like the frontend's, a `lint` script, and fixes. Stopped after two attempts per `CLAUDE.md` section 4.
- Product catalogue still static in the frontend (owner's choice); the next step would be loading products from the API.
- Residual risk in DEC-035 (crash between taking stock and creating the order). No cross-tab sync. Guest carts not built. Nothing committed.

---

## [2026-12-10] TASK-005 — Backend milestone 1: auth and products API

### Summary
Created `Backend/`: an Express + MongoDB API with register, login, logout, current user and a products list/detail. It is tested, was run by hand against a real MongoDB 9.0.9 and is **not connected to the frontend**.

### What was done
- New `Backend/` app (files listed in `ARCHITECTURE.md` section 2b), on git branch `backend`.
- Installed the approved packages (DEC-030). `npm audit`: 0 vulnerabilities.
- `Backend/src/app.test.js`: 11 tests. All pass. Two of my first test expectations were wrong (CORS header behaviour, bracket query parsing); the code was already safe, so the tests were corrected and the reasons are in the test comments.
- Docs: DEC-027 to DEC-031, `ARCHITECTURE.md`, `Backend/README.md`, `CLAUDE.md`.

### How it was done
1. Checked the npm package versions and deprecation status first.
2. Built config, db, models, middleware, routes, app and server.
3. Wrote tests against `mongodb-memory-server`, ran them, fixed, re-ran.

### Why it was done this way
- Decisions: DEC-027 (stack), DEC-028 (auth), DEC-029 (API and validation), DEC-030 (packages and tests), DEC-031 (seed).

### Diagram
```mermaid
flowchart TD
    R["Request"] --> H["helmet, CORS, 10 kb JSON limit, cookies"]
    H --> L{"auth route?"}
    L -- Yes --> RL["rate limit"] --> Z
    L -- No --> Z["zod validation"]
    Z -- invalid --> E["error handler: 400"]
    Z -- valid --> RT["route handler"]
    RT --> DB[("MongoDB")]
    RT -- throws --> E
    RT --> OK["JSON response"]
```

### Error handling & edge cases
| Case | Handling |
|---|---|
| Missing or weak environment variables | Start-up stops, names the variable, never prints the value |
| MongoDB unreachable | 5-second timeout, clear message, exit code 1 |
| Duplicate email | 409 `EMAIL_TAKEN` |
| Unknown email vs wrong password | Same 401 message; dummy hash keeps timing similar |
| Unknown body fields, operator objects, bad ids, bad JSON, oversized body | 400 or 404 with the standard error shape |
| Search with regex characters | Escaped, matched literally |
| Unexpected error | Generic 500; detail only in the log |

### Security notes
- No secrets in code. `.env` is git-ignored; only `.env.example` (no values) exists.
- Passwords hashed with argon2, never returned or logged. httpOnly cookie, CORS allow-list, helmet, rate limit.

### Tests
- Added 11 (config, auth, products, app). Run: all pass. `npm audit`: 0 vulnerabilities.
- Manual run on 2026-12-10 against MongoDB 9.0.9 (throwaway database, dropped afterwards, settings passed inline so `.env` was not touched): seed twice gave 16 products (safe to repeat); health, search, register, `/me`, wrong-password login (401) and logout (204) all behaved as expected. Tests also pass on Node 26.15.0.

### Assumptions / open items / not done
- No ESLint in `Backend/` (needs approval). No cart, orders, reviews or wish list on the server. Frontend not connected.
- Registering reveals existing emails; tokens cannot be revoked (DEC-028).
- Nothing committed.

---

## [2026-12-10] TASK-004 — Fix open items: review form and repo clean-up

### Summary
Built the "Write a product review" form and deleted the stray files from TASK-003. Backend folder, real auth and commits were left alone on purpose.

### What was done
- New `src/components/ReviewForm.jsx`; `Reviews.jsx` shows user reviews first.
- `reviews` added to the store: `reducer.js` (`review/save`), `sanitize.js`, `selectors.js` (`reviewsFor`).
- Deleted: root `package.json`, `package-lock.json`, `node_modules/`, `Frontend/package-lock.json`, `Frontend/UI_Page`, empty `src/context/`, `.playwright-mcp/`. Each was checked first (only `react-router-dom`, empty files, screenshots).
- Tests: 51 to 55. Lint clean, build OK.

### Why
- Decision DEC-026. Deletion was requested by the owner ("fix the risks").

### Diagram
```mermaid
flowchart TD
    B["Write a product review"] --> S{"Signed in?"}
    S -- No --> L["/login, then back"]
    S -- Yes --> F["ReviewForm: validate"]
    F -- invalid --> F
    F -- valid --> R["review/save replaces own older review"]
    R --> W["sanitize on load, saved to localStorage"]
```

### Error handling & edge cases
| Case | Handling |
|---|---|
| Rating outside 1-5, short text | Field errors, nothing saved |
| Second review of same product | Replaces the first |
| Edited storage (bad stars, unknown product, duplicates) | Dropped by `sanitize` |
| HTML in a review | Rendered as text |

### Security notes
- No new dependency. Review text is capped (80 and 1000 characters).

### Tests
- Added 4: reducer, sanitize, and two page flows (sign-in redirect; validate, save, replace). All 55 pass.

### Assumptions / open items / not done
- Reviews do not change the average rating. Backend, real sign-in/payment and commits are not done.

---

## [2026-12-10] TASK-003 — Make the whole frontend work: cart, checkout, orders, accounts, navigation, tests

### Summary
Every visible button now does something. Users can add to cart, change quantities, check out, see orders, register, sign in, keep a wish list and use the section links. All data is saved in the browser. 51 automated tests were added.

### What was done
- Built the store (`src/store/`) and wired Navbar, product page, `BuyBox`, `FrequentlyBought`, `CartSidebar`.
- Added pages: `Cart`, `Checkout`, `Orders`, `OrderDetail`, `Register`, `Account`, `Wishlist`, `Collection`.
- Added `RequireAuth`, `Field`, `AuthForm`, `CartLine`, `src/utils/*`, `src/data/navigation.js`, `payments.js`.
- Added Vitest, React Testing Library, jsdom (and the required `@testing-library/dom`).

### How it was done
1. Wrote a pure reducer, then `sanitize` for stored data, then the provider.
2. Built pages from existing components where possible.
3. Wrote tests; they found real bugs (below); fixed the code, not the tests.
4. Checked the full flow in a real browser: no console errors.

**Files changed**
| File | Change | Reason |
|---|---|---|
| `src/store/*`, `src/utils/*` | New | State, saving, validation |
| `src/pages/*` (8 new, `Home`/`Product`/`Search` edited) | New/Modified | Features |
| `src/components/*` | New and modified | Cart, forms, auth |
| `src/router.jsx`, `src/main.jsx`, `src/App.jsx` | Modified | New routes, provider |
| `src/*.test.js(x)`, `vite.config.js`, `package.json` | New/Modified | Tests |
| `docs/*`, `README.md`, `CLAUDE.md` | Modified | Documentation rules |

### Why it was done this way
- Decisions: DEC-020 (tests), DEC-021 (store), DEC-022 (accounts), DEC-023 (checkout), DEC-024 (navigation), DEC-025 (Buy Now).

### Diagram
```mermaid
flowchart TD
    P["Product / Cart / Checkout pages"] -->|"dispatch"| R["reducer"]
    R --> S["state"]
    S --> P
    S --> W["write to localStorage"]
    L["read from localStorage"] --> V["sanitize"] --> S
    T["storage event from other tab"] --> V
```

### Error handling & edge cases
| Case | Handling |
|---|---|
| Storage blocked or full | App works in memory; warning bar shown |
| Edited or broken stored data | `sanitize` drops bad parts |
| Quantity above stock or 10 | Cut to the limit; message shown |
| Another user's order id | "Order not found" |
| Double-click on Place order | `placed` guard stops a second order |
| Unsafe return path (`//evil`) | Ignored, goes to `/` |

### Security notes
- No passwords or card data stored. No `dangerouslySetInnerHTML`. `npm audit`: 0 vulnerabilities.

### Tests
- Added 51: reducer 14, sanitize 9, utils 11, app flows 17. All pass. Lint clean, build OK.
- Bugs found by tests: "1 items" label, hidden stock message, error text in input label, missing `matchMedia` in jsdom.

### Assumptions / open items / not done
- "Write a product review" is still inert.
- Passwords are not checked (demo). No backend yet.
- Stray files and the empty `src/context/` folder await the owner's decision.
- Nothing was committed.

---

## [2026-12-10] TASK-002 — Record that the backend gets its own `Backend/` folder

### Summary
The owner said the backend will be created in a new folder called `Backend`, and that all backend-related data will be stored there. Logged it as DEC-019 and named the planned folder in the rules and architecture docs. No folder or code was created.

### What was done
- Added decision record DEC-019.
- Added `Backend/` (planned) to the key folders in `CLAUDE.md` section 1.
- Updated the system overview in `ARCHITECTURE.md` (status table and diagram label).

### How it was done
1. Added DEC-019 at the top of `docs/DECISIONS.md` (newest first), with options, reasons and a diagram.
2. Edited one line in `CLAUDE.md` section 1 and two lines in `docs/ARCHITECTURE.md` section 1.
3. Parsed the Mermaid diagrams in all three docs again.

**Files changed**
| File | Change | Reason |
|---|---|---|
| `docs/DECISIONS.md` | Modified (DEC-019 added) | Required by `CLAUDE.md` 7.2 |
| `docs/ARCHITECTURE.md` | Modified (2 lines) | Structure plan changed (`CLAUDE.md` 7.1) |
| `CLAUDE.md` | Modified (1 line) | Key folders list |
| `docs/WORKLOG.md` | Modified (this entry) | Required by `CLAUDE.md` 7.1 |

### Why it was done this way
- It was the owner's instruction, and the rules require every decision to be logged.
- The folder was not created because the owner said "we will create" it, and no backend work is approved yet.
- Decisions: DEC-019.

### Diagram
```mermaid
flowchart TD
    A["Owner: backend goes in a new Backend folder"] --> B["Log DEC-019"]
    B --> C["Update CLAUDE.md key folders"]
    B --> D["Update ARCHITECTURE.md overview"]
    C --> E["Check Mermaid diagrams"]
    D --> E
    E --> F["Backend folder stays uncreated until backend work starts"]
```

### Error handling & edge cases
| Case | Handling |
|---|---|
| Owner's message did not answer the open questions about the cart plan | Left the cart plan unstarted and asked again |
| `Backend/` does not exist yet | Docs say "planned, not created" so they stay accurate |

### Security notes
- Decision reasoning notes that server secrets must stay out of `Frontend/`. No secrets were written anywhere.

### Tests
- Added: none (documentation only).
- Run: Mermaid parse of `ARCHITECTURE.md`, `DECISIONS.md` and `WORKLOG.md`. Result in the chat summary.

### Assumptions / open items / not done
- Backend stack and database are not decided. That needs a new decision when the backend phase starts.
- The cart plan (Add to cart, Buy Now, sidebar, reviews) is still waiting for the owner's answers.

---

## [2026-12-10] TASK-001 — Add project rules and backfill the docs

### Summary
Added `CLAUDE.md` and `DOC_TEMPLATES.md` to the project, then wrote `ARCHITECTURE.md`, `DECISIONS.md` and this worklog from the existing code. The docs now describe the app as it stands after the pages work (home, product, search, cart placeholder, sign-in, 404).

### What was done
- Put the owner's `CLAUDE.md` at the project root and filled the section 1 placeholders from facts in the repo.
- Saved `DOC_TEMPLATES.md` unchanged in `docs/`.
- Wrote `docs/ARCHITECTURE.md` with a system diagram, component and route tables, three flow diagrams, a data model, two state diagrams, a security model and an integrations table.
- Wrote `docs/DECISIONS.md` with 18 records (DEC-001 to DEC-018). Each has context, options, the choice, why and consequences. Unconfirmed choices are marked "Assumed".
- Created this worklog.

### How it was done
1. Listed every project file, read `package.json` for scripts and dependencies, and checked git for project history. Found none (the repo root is the home folder, and its only commit is unrelated).
2. Found items outside the app folder that matter to the docs: a stray `package.json`, `package-lock.json` and `node_modules` at `Amazon Clone/`, and an empty `Frontend/UI_Page`. Recorded them in `ARCHITECTURE.md` section 8. Deleted nothing.
3. Wrote the docs from the code as built and from the build sessions. Checked claims against the code (route list, component list, image counts, stock rules).
4. Extracted every Mermaid block from the three docs and parsed each one with Mermaid in a browser to confirm the syntax is valid (see Tests).

**Files changed**
| File | Change | Reason |
|---|---|---|
| `CLAUDE.md` | Added | Standing rules, requested by the owner |
| `docs/DOC_TEMPLATES.md` | Added | Templates for the docs, requested by the owner |
| `docs/ARCHITECTURE.md` | Added | Required by `CLAUDE.md` 7.1; backfill requested by the owner |
| `docs/DECISIONS.md` | Added | Same as above |
| `docs/WORKLOG.md` | Added | Required by `CLAUDE.md` 7.1 |

No application code was touched.

### Why it was done this way
- The owner asked for the rules to be followed at all stages, so the docs had to exist before the next task.
- Rules and docs sit at the project root so they also cover a future backend (DEC-017).
- Status labels in the decision log separate what the owner decided from what the assistant assumed.
- Decisions: DEC-001 to DEC-018 (backfilled), DEC-017 (new in this task), DEC-018 (opened in this task).

### Diagram
```mermaid
flowchart TD
    A["Owner supplies CLAUDE.md and DOC_TEMPLATES.md"] --> B["Save both under Amazon Clone"]
    B --> C["Fill section 1 placeholders from the repo"]
    C --> D["Read code, package.json and git history"]
    D --> E{"Project history in git?"}
    E -- No --> F["Rebuild decisions from code and build sessions"]
    E -- Yes --> G["Read commit messages"]
    F --> H["Mark unconfirmed choices as Assumed"]
    G --> H
    H --> I["Write ARCHITECTURE, DECISIONS, WORKLOG"]
    I --> J["Parse every Mermaid diagram"]
    J --> K["Report files, decisions, tests, risks"]
```

### Error handling & edge cases
| Case | Handling |
|---|---|
| No git history for the project | Said so in the docs; used the code and sessions; marked reconstructed reasons as "Assumed" |
| `CLAUDE.md` placeholders in section 1 | Filled only with facts from the repo. The "Off-limits" line is the owner's original text. |
| Stray install files outside the app folder | Documented, not deleted. Deleting needs approval (`CLAUDE.md` section 3). |
| A rule the project cannot meet (typing, tests, mock data) | Recorded as a "Deviation" in DEC-001, DEC-005, DEC-016, DEC-018 |
| Template placeholder `[describe task]` in the owner's task prompt | Not acted on. There is no task to do until it is filled in. |

### Security notes
- No secrets, keys or personal data were written to any doc.
- The owner's email address and other account details were not used.
- No application code, dependencies or settings were changed.

### Tests
- Added: none. This task changed documentation only.
- Run: all Mermaid blocks in `ARCHITECTURE.md`, `DECISIONS.md`, `WORKLOG.md` and the templates parsed with Mermaid in a browser. Result is in the chat summary for this task.
- `npm run lint` and `npm run build` were last run on 2026-12-10 before this task and passed. They were not affected by this task.
- Gap: the project has no automated tests (DEC-018).

### Assumptions / open items / not done
- Decision dates before 2026-12-10 are approximate; the build sessions ran from 2026-12-08 to 2026-12-10.
- Owner to confirm every record marked "Assumed" in `DECISIONS.md`.
- Owner to decide on DEC-018 (test tooling).
- Not done: a project `README.md` update. The README is still the Vite starter text. `CLAUDE.md` 7.1 expects setup and run steps there.
- Not done: clean-up of the stray install files and `.playwright-mcp/`, pending approval.
- Not done: wiring "Add to cart" and the cart page (next planned task).
