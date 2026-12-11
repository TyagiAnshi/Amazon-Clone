# Decisions

Newest first. Never delete a record. Mark old ones `Superseded by DEC-###` instead.

> **Backfilled on 2026-12-10 (TASK-001).** DEC-001 to DEC-018 were reconstructed from the code and from the build sessions held between 2026-12-08 and 2026-12-10. The git repository holds no history for this project, so there were no commit messages to read.
>
> **Status meanings used here**
> - **Accepted**: the owner asked for it or approved it in the conversation.
> - **Assumed (not confirmed)**: Claude chose it while building. The owner has not explicitly confirmed it. The reasons are reconstructed.
> - **Proposed**: not done yet, needs the owner's decision.
>
> **Deviations from `CLAUDE.md`** are marked "Deviation" inside the record: DEC-001 (typing), DEC-005 and DEC-016 (sample data). DEC-018 (no tests) was a deviation until DEC-020 added tests.

---

## DEC-055 — Phone header in two rows, account menu opens on hover only where hover exists
- **Date:** 2026-12-12
- **Status:** Accepted (owner asked for a tidier phone header and a one-tap account menu)
- **Related task:** TASK-026
- **Related:** DEC-050 (mobile pass)

### Decision
- At 760px and below the header is logo, account and cart on one row, then search, then "Deliver to" as one line (`App.css`, `components/Navbar.jsx`). "Returns & Orders" is hidden on phones because Your Orders is in the account page and menu. At 360px and below the logo shrinks and the cart shows only its icon and count (its accessible name is unchanged).
- The account menu's `:hover` and `:focus-within` rules sit inside `@media (hover: hover)`. On a touch screen a tap now follows the link in one step instead of first opening the hover menu.
- Also fixed earlier the same day: the Account page's `.thumbs` class clashed with the home page cards, so it became `.acct-thumbs`.

### Alternatives considered
- A tap-to-open account menu with JavaScript: more code and state for a menu the Account page already covers.
- Keeping "Returns & Orders" on phones: forced a third header row or overflow at 360px.

### Impact / risks
- Phone users no longer see the "Buy it again" menu; they reach the same links from the Account page.
- Checked at 390, 360 and 320px in a browser; not on a physical phone.

---

## DEC-054 — Amazon Pay wallet: balance on the user, atomic changes, a statement list
- **Date:** 2026-12-12
- **Status:** Accepted (owner chose: wallet as a payment method when the balance covers the total, free demo top-ups with caps, refund on cancel, visible transactions)
- **Related task:** TASK-025
- **Related:** DEC-053 (promo codes), DEC-035 (no transactions)

### Decision
- **Balance** is `User.balance` in whole rupees. It changes only through single atomic updates in `Backend/src/wallet.js`, each with its rule in the filter: top-up needs `balance <= 50000 - amount`; debit needs `balance >= amount`. Two requests at once cannot overspend or overfill.
- **Top-up** `POST /api/wallet/topup {amount}`: whole rupees, 1 to 10,000 per top-up, balance at most 50,000. Free and instant; no real money moves.
- **Pay** with `payment: "wallet"` on `POST /api/orders`: the whole total (items after product coupons, less any promo code) is debited after stock is taken and before the order is saved. If the order then fails, the money is credited back. Not enough balance gives `INSUFFICIENT_BALANCE` and nothing changes.
- **Cancel** a wallet order: the same atomic status flip that restores stock also refunds the amount paid, so a repeat or simultaneous cancel refunds once. Cash, UPI and card orders never touch the wallet.
- **Statement** `WalletTxn` (credit or debit, reason `topup`, `order` or `refund`, amount, balance after, order id). It is written after the balance changes, so the balance is the truth and the list is the record. `GET /api/wallet` returns the balance and the last 50 lines.
- **UI.** The Amazon Pay page shows the balance, an Add money form and the statement. At Checkout the "Amazon Pay balance" option is disabled with a reason when the balance is below the total, and falls back to Cash on Delivery if the total grows or a code is removed.

### Alternatives considered
- Store the balance as a sum of the statement: always consistent but slow and hard to guard against overspending atomically.
- Partial wallet payment: rejected by the owner; the whole total only.
- Whole rupees vs paise: whole rupees, since every price in the shop is whole rupees.

### Impact / risks
- Without transactions, a crash after a debit and before the order is saved would lose the money until fixed by hand. The window is small and the failure path credits back.
- A statement line can be missing if its write fails after the balance changed (logged). The balance stays right.
- A refund can take the balance above ₹50,000 if the shopper topped up in between; the cap only applies to top-ups.
- Existing accounts have no `balance` field; reads treat it as 0 and the top-up filter accepts a missing field.

---

## DEC-053 — Promo codes: stacked on product coupons, one use per shopper, checked by the server
- **Date:** 2026-12-12
- **Status:** Accepted (owner chose stacking, percent with cap, minimum, expiry and once per shopper)
- **Related task:** TASK-024
- **Related:** DEC-044 (product coupons)

### Decision
- **Model.** `Coupon` (`models/Coupon.js`): `code`, `percent` (1-90), `maxOff` (rupees), `minOrder`, `expires`, `usedBy` (shopper ids). The seed adds WELCOME10 (10%, up to ₹500, from ₹999), FESTIVE15 (15%, up to ₹1,500, from ₹4,999) and SAVE5 (5%, up to ₹200, from ₹499), all ending 2027-01-31, and keeps `usedBy` when re-run.
- **Order of discounts.** Product coupons first (item prices), then the code takes `min(floor(total × percent / 100), maxOff)` off the total. `rules.js: codeOff`, `pricing.js: checkCode`.
- **Where it is applied.** `POST /api/orders` accepts `couponCode`. The server re-checks it, claims it with one atomic update (`usedBy` must not contain the shopper), saves `couponCode` and `codeOff` on the order. Item prices stay as paid after product coupons; the order total is items minus `codeOff`.
- **Preview.** `POST /api/coupons/check` (signed in) prices the user's own cart and returns the discount without claiming. `GET /api/coupons` (public) lists codes that have not ended, shown on the Coupons page.
- **Failures.** A refused order, or a failure after the claim, releases the code. Cancelling an order frees its code again, like product coupons.
- **Messages.** Unknown or badly formed, expired, below the minimum ("Add items worth ₹N more") and already used.
- **UI.** The code box sits in the Checkout summary only (`components/PromoCode.jsx`). The Cart page does not have one, to keep the cart simple.

### Alternatives considered
- Discount per item: harder to cap and to explain. Rejected.
- Computing the discount in the browser: never trusted for money.
- A code that stays used after cancel: stricter but inconsistent with product coupons.

### Impact / risks
- Codes are public in the Coupons page list (demo). A real shop would keep private codes out of a public list.
- Without transactions a crash between the claim and the order could leave a code claimed with no order; the shopper would see "already used" (same class of risk as DEC-035).
- Atlas needs `npm run seed` to create the codes.

---

## DEC-052 — Guest cart kept in the browser (exception to "no browser storage")
- **Date:** 2026-12-12
- **Status:** Accepted (owner approved localStorage for the guest cart, ids and quantities only)
- **Related task:** TASK-023
- **Related:** DEC-021 and DEC-028 (user data lives on the server), DEC-033 (sign-in guard)

### Decision
- A visitor who is not signed in can add to the cart. The cart is stored in `localStorage` under `guestCart` as `[{ id, qty }]` and nothing else (`store/guestCart.js`). No names, addresses or tokens.
- On read, `cleanCart` drops anything that is not a unique integer id with a quantity of 1 to 10, and keeps at most 20 lines. Edited or corrupt storage gives an empty cart.
- Adds follow the server's rules: sold-out and unknown products are skipped, quantity stops at 10 or the stock, and a cart over 20 lines shows "Your cart is full."
- On sign-in or register, `mergeGuestCart` sends the lines to `POST /api/cart/items` (the server applies its own limits) and then clears the browser copy. If that call fails, the account is still signed in, the browser copy is kept and a message says so.
- Checkout, wish list and reviews still need an account. The Cart page tells guests to sign in to check out.
- Actions wait for the first sign-in check (`known` promise in `store/actions.js`) before choosing guest or server, so an early click is not treated as a guest's.

### Alternatives considered
- Keep forcing sign-in on every add: simple, but loses sales intent. Rejected by the owner.
- A server-side guest cart with a cookie: needs a new collection and clean-up job. Heavier than ids in the browser.

### Impact / risks
- This is the only data written to browser storage. Another tab sees changes after a reload.
- Stored prices are never trusted: lines hold ids only and prices come from the catalogue.
- Tests: `store/guestCart.test.js`, plus guest, reload, merge and merge-failure tests in `app.test.jsx`.

---

## DEC-051 — The shop loads its catalogue from the API, with the bundled copy as fallback
- **Date:** 2026-12-12
- **Status:** Accepted (owner approved loading from the API with the bundled file kept as fallback)
- **Related task:** TASK-022
- **Related:** DEC-036 (seed reuses the frontend file), DEC-044 (coupons live in the catalogue)

### Decision
- **Source of truth.** At start-up the shop calls `GET /api/products` and keeps the result in the store (`state.products`, `state.catalogue` = `server` or `bundled`). The list endpoint now returns up to 500 products (was 100).
- **Fallback.** If the call fails, or the reply is not a non-empty list of products with the expected fields (`isCatalogue` in `store/actions.js`), the shop keeps `src/data/products.js`, so browsing works while the API sleeps or is down. The failure is logged with `console.warn` and never shows an error banner.
- **No blocking.** The page does not wait for the catalogue; products appear from the bundled copy first and switch when the server answers.
- **Fresh stock.** The catalogue is fetched again after an order is placed and after one is cancelled.
- **One way to read products.** Pages and selectors use `state.products` (`findProduct` in `store/selectors.js`), not the file. `sections[].list(products)` and `couponProducts(products)` now take the list. Order pages fall back to the title stored on the order if a product is missing.
- The seed script still reads `src/data/products.js`, so the file stays the way to change the catalogue until there is an admin screen.

### Alternatives considered
- API only, no bundled copy (an empty site while Render wakes or when offline).
- Keeping the static import and only refreshing stock (the duplicate stays).

### Consequences
- Prices, stock and coupons shown now match what the server charges, including after a re-seed without a new frontend deploy.
- The bundled copy can be stale; it is used only when the API cannot be reached.
- The Coupons page shows "No coupons right now" when none are active. This matters after 31 Jan 2027, when every coupon ends.

---

## DEC-050 — Mobile layout: collapsible filters and stacked pages
- **Date:** 2026-12-12
- **Status:** Accepted (owner asked for a mobile pass; the approach is assumed)
- **Related task:** TASK-021

### Decision
- **Checked at 390 px wide** in a real browser on 13 pages, by measuring sideways overflow. Three pages overflowed: Customer Service (by 694 px), Amazon Pay (119) and Grocery (37). After the fixes all 13 measure 0.
- **Cause and fix.** The "stack on mobile" rules for Amazon Pay and Customer Service sat above the desktop rules in `App.css`, so the desktop rules won. The phone rules now live in one block at the end of the file. Stacked grids use `minmax(0, 1fr)` so wide content shrinks. The Grocery top menu scrolls sideways.
- **Filters collapse.** `components/FilterPanel.jsx` wraps the filter sidebar of Search, Grocery and Coupons. Under 800 px CSS hides it behind a "Show filters" button, so products are not pushed far down the page. On wide screens the button is hidden and the panel is always shown.
- Smaller tiles, banner and Amazon Pay tiles on phones.

### Alternatives considered
- A bottom sheet or full-screen filter dialog (more code and focus handling).
- Leaving filters open above results (what it did before).

### Consequences
- The page is tested only at 390 px and the desktop sizes already used; tablets between are covered by the same breakpoints but not measured one by one.
- The cart panel stays hidden under 1100 px, as before.

---

## DEC-049 — Order cancellation and verified-purchase reviews
- **Date:** 2026-12-12
- **Status:** Accepted (owner chose "cancel only"; the verified rule is assumed)
- **Related tasks:** TASK-020
- **Related:** DEC-035 (server-priced orders, no transactions), DEC-044 (coupons)

### Decision
- **Order status.** `Order.status` is `placed` (default; orders made before this field count as placed) or `cancelled`, plus `cancelledAt`. `publicOrder` returns `status`.
- **Cancel.** `POST /api/orders/:id/cancel` (owner only; a bad, unknown or someone else's id is "not found"). One atomic update flips `placed` to `cancelled`; only the call that flips it puts the stock back (`giveBack`), so repeated or simultaneous requests restore it once. A second cancel just returns the cancelled order. Any placed order can be cancelled: the demo has no shipped or delivered state.
- **Coupons.** A cancelled order no longer counts as using a coupon, on the server (`couponsUsed`) and in the shop (`usedCoupons`), so the shopper can use it again.
- **Shop.** The order page has Cancel order with a confirmation ("Yes, cancel order" or "Keep order"); the order page and list show a red "Cancelled".
- **Returns are not built:** there is no delivery state to return from.
- **Verified purchase.** `Review.verified` is set by the server each time a review is saved: true when the writer has a not-cancelled order containing the product. The request cannot set it (unknown fields are rejected). The shop shows the badge only for a real review with `verified`. The generated sample reviews no longer say "Verified Purchase", because they are not purchases (they did before, and real reviews did not).

### Alternatives considered
- Cancel plus a return request after 7 days (records only; nothing to refund).
- Computing "verified" on every read (more queries; a later cancel would change old reviews).
- Reversing the status flip if the stock restore fails (more code; a stuck state is worse than a logged error).

### Consequences
- With no transactions, a crash right after the status flip could leave stock unrestored; the error is logged (as in DEC-035).
- A review stays verified if the order is cancelled after the review was saved, until the review is saved again.

---

## DEC-048 — Search page: sort and filters in the page, shared filter data
- **Date:** 2026-12-12
- **Status:** Accepted (owner asked for search sorting and filters; the details are assumed)
- **Related task:** TASK-019
- **Related:** DEC-041, DEC-042 (the same filter function and groups)

### Decision
- **Sort** (select above the results): Featured (catalogue order), Price low to high, Price high to low, Avg. customer review, Biggest discount. `sortProducts` in `src/utils/productFilter.js` is pure, returns a new array, keeps the order of equal items, and treats an unknown key as Featured.
- **Filters** (left sidebar, like Grocery and Coupons): Department (the categories found by the search), Customer Reviews, Price buckets, Discount, Coupons only, and Clear filters. They use the existing `filterProducts`.
- **Shared data:** `priceBuckets` and `discountSteps` moved from `data/grocery.js` to the new `data/filters.js`, together with the sort options.
- **State lives in the page**, not in the URL, and resets for each new search (`key={q}`), so a filter for one search never hides results of the next. Sorting and filters apply to the catalogue in the browser.
- The "No results" page still shows when the words match nothing; a filter that matches nothing shows an inline message with Clear filters.

### Alternatives considered
- Keeping sort and filters in the URL (shareable links, more code).
- Sorting and filtering on the server (needs the shop to load products from the API first).

### Consequences
- A sorted or filtered view cannot be shared as a link.
- Department options come from the search words, so they never offer an empty department.

---

## DEC-047 — "All" side menu and a closable cart panel
- **Date:** 2026-12-12
- **Status:** Assumed (not confirmed): the owner gave screenshots and no options; Claude applied the earlier choice to list only entries that work (DEC-046)
- **Related task:** TASK-018

### Decision
- **"All" opens a drawer** (`components/SideDrawer.jsx`, entries in `data/drawer.js`) over a dark backdrop, with the shopper's name on top. It closes on a link, the X, the backdrop or Escape. Before, "All" was a link to the search page.
- **Sections:** Trending (Bestsellers, Today's Deals), Shop by Category (the product categories from the catalogue, five shown and "See all" for the rest, each opening a search for that category), Programs & Features (Amazon Pay, Coupons, Grocery & Gourmet Foods), Help & Settings (Customer Service, Your Account or Sign in, Sign Out).
- **Left out because nothing exists behind them:** New Releases, Digital Content and Devices (Echo, Fire TV, Kindle, Audible, Prime Video, Music), Amazon Launchpad, Business, Handloom, Gift Cards & Recharges, and the sub-menus.
- **Cart panel can be closed** (`components/CartSidebar.jsx`): an X hides it and a small cart tab with the item count brings it back. The choice is kept while browsing (the component stays mounted) and resets on reload; nothing is written to browser storage.

### Alternatives considered
- Showing every entry with the missing ones disabled.
- Remembering the closed cart in browser storage.

### Consequences
- The drawer shows fewer entries than the screenshots; adding one later means adding a page first.
- Two small screens (under 1100 px) never show the cart panel or its tab, as before.

---

## DEC-046 — Saved delivery addresses, account menu, location window and account page
- **Date:** 2026-12-12
- **Status:** Accepted (owner chose: menu plus redesigned account page, addresses saved on the server, only entries that work)
- **Related task:** TASK-017
- **Related:** DEC-035 (the server validates orders), DEC-044

### Decision
- **Addresses live on the server.** `User.addresses` (up to 10, a subdocument list) and `User.defaultAddress` in `Backend/src/models/User.js`. Endpoints in `routes/addresses.js` under `requireUser`: `GET /api/addresses`, `POST /api/addresses`, `PUT /api/addresses/:id/default`, `DELETE /api/addresses/:id`. Every reply is the full list with `isDefault`.
- **One address rule.** `addressBody` in `rules.js` (zod) is used for saved addresses and for placing an order, so the two cannot drift. The shop's form fields and messages are shared in `src/data/addressFields.js`.
- **Default.** The chosen one if it still exists, else the first. Deleting the default therefore needs no extra write. Choosing an address in the location window sets the default (the window says "Default address").
- **Limit and safety.** The limit of 10 is part of the update filter (atomic). `:id` must be 24 hex characters; the lookup is inside the user's own list, so another user's id is "not found".
- **Account menu** (`components/AccountMenu.jsx`): opens on hover or keyboard focus with CSS only (`:hover`, `:focus-within`); the link itself opens `/account`. It shows only entries that exist: Buy it again (up to 3 products from past orders, in stock), Shopping List (the wish list), Your Account, Your Orders, Your Addresses, Customer Service, Sign Out. A visitor sees Sign in and Start here. Entries from the screenshot we do not have (Prime Video, Baby Wishlist, Seller Account and others) are left out.
- **Location window** (`components/LocationModal.jsx`): saved addresses, "Add an address" (to `/addresses`), and any 6-digit pincode. A typed pincode lives only in memory for the visit (the store never writes user data to browser storage) and is dropped when a saved address is chosen.
- **Pages:** `/addresses` (list, set default, remove, add form; behind `RequireAuth`) and a redesigned `/account` (quick links, order cards, shopping list card, default address).
- **Checkout** pre-fills the form from the default address; every field can still be changed.

### Alternatives considered
- Addresses taken from past orders (no add or delete).
- Pincode only.
- A native `<dialog>` (not supported by the test environment) and a JavaScript menu (more code than CSS).

### Consequences
- No re-seed; existing users simply have no saved addresses.
- A pincode typed in the window is lost on reload.
- Saving an address at checkout ("save this address") is not built; addresses are added on `/addresses`.

---

## DEC-045 — Env files: backend loads `.env` with Node's flag; frontend gets an optional proxy variable
- **Date:** 2026-12-12
- **Status:** Accepted (owner chose a local `.env` and a frontend `.env.example`)
- **Related task:** TASK-016

### Decision
- **Backend loads `.env`.** Nothing loaded it before, so a `.env` was silently ignored. `npm run dev` and `npm run seed` now use `node --env-file-if-exists=.env` (built into Node, no new dependency). `npm start` is unchanged: Render and other hosts set real environment variables. A value already set in the shell wins over the file, so `MONGODB_URI='<Atlas>' npm run seed` still targets Atlas.
- **Local `Backend/.env`** holds development values only: local MongoDB, a freshly generated `JWT_SECRET`, `CLIENT_ORIGIN=http://localhost:5173`, `PORT=4000`, `TRUST_PROXY=0`. It is git-ignored. No Atlas password or production secret goes in it.
- **Frontend `.env.example`** documents one optional variable, `VITE_API_PROXY` (default `http://localhost:4000`), read in `vite.config.js` to choose where the dev server forwards `/api`. The browser bundle never reads it.
- `Backend/.env.example` now says port 5173 (it said 5174).

### Alternatives considered
- The `dotenv` package (a new dependency, not needed on Node 22+).
- No frontend variable (nothing to configure).

### Consequences
- A `.env` with `MONGODB_URI` pointing at local MongoDB makes `npm run seed` seed the local database unless the variable is set in the shell.
- `--env-file-if-exists` needs Node 22.9 or newer for local runs (Node 26 locally).

---

## DEC-044 — Coupons: one source in the catalogue, an end date and one use per shopper
- **Date:** 2026-12-12
- **Status:** Accepted (owner chose once per shopper per product, one shared end date)
- **Related task:** TASK-015
- **Supersedes:** the `id % 4` rule in `Backend/src/rules.js` and `src/data/coupons.js` from DEC-043. Related: DEC-035.

### Decision
- **One source.** `coupon` (0, 5, 10 or 15) and `couponEnds` are fields of each product in `Frontend/Amazon-Clone/src/data/products.js`. `npm run seed` copies them into MongoDB (new fields on `models/Product.js`). The server reads the database; the shop reads the file. The rule is written once, in the catalogue.
- **Expiry.** One shared date, `COUPON_ENDS` = 2027-01-31 23:59:59 IST (assumed; change it in one place). After it, `couponFor` in `rules.js` returns 0 and the shop hides the coupon.
- **One use per shopper per product.** At order time `couponsUsed` in `routes/orders.js` reads the shopper's past orders (items with `couponPercent > 0`). A product already used is charged in full. The coupon covers every unit of that line in the order.
- **Shop mirrors the decision.** `usedCoupons` in `store/selectors.js` reads the loaded orders; the cart, checkout, product page and Coupons page show "already used" instead of a price the server will not charge.
- **Tests use a fixed clock** (`src/test/setup.js` fakes only `Date`; backend tests set a far-future end date), so they do not break when the coupons end.

### Alternatives considered
- Keep two copies of the rule and test them.
- A total cap on uses (needs an atomic counter that is restored when an order fails).
- Per-product end dates.

### Consequences
- **Re-seed Atlas** (`npm run seed`) so products get `coupon` and `couponEnds`. Until then the server gives no coupons, and the shop would show prices the server will not charge.
- Two orders placed at the very same moment could both get a coupon, because usage is read before the order is saved. The cart claim makes this narrow; a unique usage record would close it.
- The shop only sees the latest 50 orders, so for a shopper with more, an old used coupon may still show. The server still charges correctly.

---

## DEC-043 — Coupons applied automatically at checkout, rule in code
- **Date:** 2026-12-12
- **Status:** Accepted (owner approved the plan: automatic, rule in code)
- **Related task:** TASK-014
- **Supersedes:** the "display only" part of DEC-041. The fixed rule and the "no limits" consequence are superseded by DEC-044. Related: DEC-035 (server prices orders).

### Decision
- **The server applies the coupon.** `couponPercent` and `paidPrice` in `Backend/src/rules.js` (same `id % 4` rule, 0, 5, 10 or 15 percent, rounded to whole rupees). `POST /api/orders` in `routes/orders.js` charges `paidPrice` and ignores any client price.
- **The order records it.** `Order.items[].price` is now the price paid, and a new `items[].couponPercent` says which coupon was used. Older orders have no such field and are shown as 0.
- **The frontend shows the same number.** `couponPrice` in `src/data/coupons.js` feeds the cart subtotal (`store/selectors.js`), `CartLine`, `Checkout`, the product-page note and the order detail line.
- **Automatic.** No clipping or codes: any item with a coupon is always discounted.

### Alternatives considered
- Clip-then-apply coupons stored per user (a new collection and endpoints).
- A `Coupon` collection with expiry (a model, seed step and admin data).

### Consequences
- The two copies of the rule (backend and frontend) must stay equal. Tests on both sides pin the prices. A shared source would need a new decision.
- No expiry, usage limit or stacking: every shopper always gets the coupon.
- No re-seed needed. Existing orders keep their old prices.

---

## DEC-042 — Grocery page redesign: own route, 18-category tree, mixed working and display-only filters
- **Date:** 2026-12-12
- **Status:** Accepted (owner chose each option when asked)
- **Related task:** TASK-013
- **Supersedes:** part of DEC-038 (the six subcategory tabs and `SubTabs`). The `subcategory` field and API filter stay.
- **Related:** DEC-041 (shared filter layout), DEC-035

### Decision
- **Page** `/grocery` (`src/pages/Grocery.jsx`), laid out like the owner's Amazon screenshot: deals menu, left sidebar with the category tree, round category tiles, a banner, then a "Shop by category" section of product rows. `/c/grocery` now redirects to it (`Collection` redirects any section that has `to`).
- **Categories:** the 18 names from the owner's pasted tree, plus one extra, "Household & pets", for the non-food items. All 27 products were re-mapped to these slugs in `src/data/products.js` (`subcategory`). Slugs live in `src/data/grocery.js`; `?type=` selects one, an unknown value falls back to all.
- **Working filters:** Category, Customer Reviews, Price buckets, Discount thresholds, Coupons. They use `filterProducts` (now with `subcategory` and `coupon`).
- **Display only (disabled, with a note):** the other pasted groups (Brands, Diet Type, Seller, Cuisine and so on), via `DisabledFilters`. Our products have no such data.
- **Own artwork:** banner and tiles use our product photos and emoji, not Amazon images. Tile row has only Deals and Coupons, because only those pages exist.
- **Shared parts:** `RadioGroup` and `DisabledFilters` are also used by the Coupons page.
- **Deleted:** `SubTabs.jsx`, `groceryTabs` and the grocery `list`/`tabs` in `navigation.js`.

### Alternatives considered
- Keep the six tabs and add the tree as extra UI.
- Add about 100 products so every category is filled.
- Make every pasted filter work (needs brand, diet, seller data per product).

### Consequences
- Categories with no product show no row; choosing one says "No products yet".
- **Atlas must be re-seeded** (`npm run seed`) because `subcategory` values changed. The backend subcategory test on the `backend` branch must expect the new slugs (dairy-eggs is Eggs and Milk; Ice Cream is in `frozen`).

---

## DEC-041 — Coupons page: display-only coupons, filters on the left
- **Date:** 2026-12-12
- **Status:** Accepted (owner chose each option when asked)
- **Related task:** TASK-012
- **Related:** DEC-035 (the server prices orders), DEC-040

### Decision
- **Page** `/coupons` (`src/pages/Coupons.jsx`), linked from the nav bar. Layout follows the owner's screenshot: deals menu, section pills, filter sidebar on the **left** (the owner wrote "right" but chose left when asked, since the cart strip already uses the right edge), product grid.
- **Coupons are display only.** `src/data/coupons.js` gives a sample coupon by a fixed rule (`id % 4` picks 0, 5, 10 or 15 percent; 0 means no coupon), so about three in four products have one. The page shows "You pay X with N% coupon". **Checkout never applies a coupon**; the product page says so. The server still prices every order from its own data (DEC-035).
- **Working filters:** Department (category), Customer Reviews (4 stars and up), Price (two range sliders), Discount (minimum percent). They are one pure function, `filterProducts` in `src/utils/productFilter.js`, tested on its own. "Filtered by" chips and "Clear Filters" appear when a filter is active.
- **Not connected, shown disabled:** the 14 groups from the owner's pasted Amazon Gift Cards list (Brands, Recipient, Occasion, Seller, Language, and so on) in `src/data/couponFilters.js`. Our products have no such attributes. The sidebar says they are not connected. Repeated names in the paste were listed once.
- **Menu and pills:** only links that work (Today's Deals, Coupons; Grocery, Mobiles, Electronics, Bestsellers, Coupons). Gift Cards and Prime stay removed (DEC-039).

### Alternatives considered
- Real coupons applied by the server at checkout (new pricing rule and order fields).
- Gift-card products so the pasted groups work (a new catalogue category, much more data).
- Only filters that work, or full look with dead tabs.

### Consequences
- No backend or database change; nothing to re-seed.
- A shopper can see a coupon price that checkout will not honour. The labels say so, and a real coupon system would need a new decision.
- The price slider range is linear from the cheapest to the dearest coupon product, so it is coarse for low prices.

---

## DEC-040 — Amazon Pay hub is display only; Customer Service uses real orders
- **Date:** 2026-12-12
- **Status:** Accepted (owner chose these options)
- **Related task:** TASK-011
- **Related:** DEC-023 (no payment data), DEC-024 (navigation)

### Decision
- **Amazon Pay** (`/amazon-pay`, `src/pages/AmazonPay.jsx`, `src/data/amazonPay.js`) copies the layout of the reference page: balance card (always ₹0), tile sections and four promo banners. There is **no wallet, no backend and no stored data**. Every tile and shortcut is a button that shows "<name> isn’t available in the demo yet." in a status message. This keeps DEC-023 (no payment details collected).
- **Icons** are plain emoji and the heading is plain text, not Amazon's logos or artwork.
- **Customer Service** (`/customer-service`, `src/pages/CustomerService.jsx`, `src/data/help.js`) shows: a greeting, the user's latest order with links to its page, the user's orders as tiles in the Orders tab (4 at a time, "Load more"), 8 help topics that expand in place (native `<details>`), and a search box that filters them as you type. The other tabs show "Nothing here yet." Orders come from the store (already loaded from the API), so there is no new endpoint. A signed-out visitor sees the page with Sign-in links where orders would be.
- **Help text is written to describe this demo** (for example "No payment is taken in this demo, so there is nothing to refund"), not the real Amazon.
- The nav bar links both pages directly: `sections` entries may carry `to`, and `Navbar` uses it.
- The "Managing Prime", Devices and Digital Content tiles from the reference were left out; the three tiles shown all lead to a page that exists.

### Alternatives considered
- A simulated wallet with balance, add money and transactions (new model and endpoints; larger and closer to real payments).
- Static sample order tiles (no link to the user's real orders).
- Help topics as links to other pages, or display only.

### Consequences
- Amazon Pay has no behaviour to break, but also nothing real to use.
- Order status ("Refund complete") does not exist in the data, so the order card shows the arrival date instead.
- Later, a real wallet would need its own decision record.

---

## DEC-039 — Fewer nav tabs, 22 more devices, cart sidebar on every shopping page
- **Date:** 2026-12-12
- **Status:** Accepted (owner requested it and chose the options below)
- **Related task:** TASK-010
- **Related:** DEC-024 (navigation), DEC-038 (catalogue growth)

### Decision
1. **Gift Cards and Prime** are removed from `sections` in `src/data/navigation.js`. Their URLs (`/c/gift-cards`, `/c/prime`) now show "Page not found".
2. **22 devices** from dummyjson.com are appended to the catalogue (ids 44-65): 16 smartphones (new category `Smartphones`), 4 laptops and 2 tablets. Two dummyjson items already in the catalogue were skipped. The Mobiles page now lists Smartphones, Mobile Accessories and Tablets; Electronics adds Laptops.
   - **Prices (Assumed):** dummyjson dollars x 85, rounded to the nearest 100 minus 1 (for example 16999). M.R.P. from dummyjson's discount, at least 5% above the price.
3. **Cart sidebar** (`CartSidebar`) moves from the product page into the shared layout in `App.jsx`, on the **right** like the reference screenshot (the owner's text said "left", the owner chose right when asked). It shows on every shopping page and hides itself on `/cart`, `/checkout`, `/login`, `/register`, when the cart is empty, and below 1100 px width (existing rule).

### Alternatives considered
- Sidebar on the left (declined by the owner after the screenshot showed the right).
- Sidebar on product pages only (as before).
- Adding the 9 remaining dummyjson mobile accessories (not requested).

### Consequences
- Production needs a re-seed again (`npm run seed` against Atlas) so the new ids exist in the database.
- Every page now sits in a flex row (`.page`); a page that needs full width gets slightly less room while the sidebar is visible.
- Bestsellers, Deals, search and home lists grow with the catalogue.

---

## DEC-038 — Grocery lives in the same catalogue, with a subcategory
- **Date:** 2026-12-12
- **Status:** Accepted (owner chose this option, all 27 items and subcategory tabs)
- **Related task:** TASK-009

### Context
The nav link "Grocery" opened a "not available in the demo" page. The owner asked for a Grocery page with UI and backend.

### Decision
- 27 grocery items from dummyjson.com (the source of the existing sample data) are appended to `Frontend/Amazon-Clone/src/data/products.js` as ids 17-43, category `Groceries`, with a `subcategory` (`fruit-vegetables`, `dairy-eggs`, `meat-fish`, `pantry`, `drinks`, `household-pets`). Cart, checkout, orders, stock and reviews therefore work unchanged.
- **Prices (Assumed):** dummyjson dollars x 30, rounded to whole rupees. The M.R.P. is the larger of dummyjson's discount applied and 5% above the price, so every item shows a discount (an existing catalogue test requires M.R.P. > price). Other fields (warranty text, shipping, return policy) are copied as they are, so some say things like "3 year warranty" on fruit. This is sample data, like DEC-005 and DEC-016.
- **Subcategory grouping (Assumed):** chosen by Claude. Protein powder is under Pantry, Nescafe under Drinks, pet food and tissue box under Household & pets.
- **Backend:** optional indexed `subcategory` on `Product`; `GET /api/products?subcategory=` filters like `category`, so an unknown value returns an empty list and a value over 40 characters returns 400.
- **Frontend:** `Collection` renders `SubTabs` for a section that has `tabs`. The tab is `?type=slug` in the URL; an unknown `?type=` shows All.

### Alternatives considered
- A separate Grocery model with its own cart and checkout rules (much more code, two kinds of cart line).
- Using the dummyjson prices unchanged in dollars (wrong currency).

### Consequences
- Groceries also show in Today's Deals, Bestsellers, search and the home page "Popular products", because those use the whole catalogue. Electronics and Mobiles are unaffected.
- **Production needs a re-seed:** the catalogue is a static file in the frontend and a copy in MongoDB. After deploying, run `npm run seed` against Atlas, or the cart would reject the new ids.
- Product ids are the array position, so new items must only ever be appended.

---

## DEC-037 — Production: the frontend host forwards `/api` to the API; proxy count is configurable
- **Date:** 2026-12-12
- **Status:** Accepted (owner asked to fix the deployment gaps after the options were listed)
- **Related task:** TASK-008

### Context
Sign-in uses a `sameSite=lax` cookie and the client calls the relative path `/api/...`. In development the Vite proxy keeps the browser on one origin. A production host must do the same, or the cookie is not sent. Behind a proxy, Express also sees the proxy's IP unless told how many proxies to trust, so the sign-in rate limit would be shared by every visitor.

### Decision
1. **Same origin through a host rewrite** (Vercel `rewrites` or a Netlify `_redirects` 200 rule) that forwards `/api/*` to the API. No change to the cookie or the client. The steps are in the root `README.md` ("Deploying").
2. **`TRUST_PROXY`** (integer 0 to 5, default 0) in `Backend/src/config.js`, applied with `app.set('trust proxy', ...)` in `Backend/src/app.js`. A number, never `true`, because `true` lets a client fake its IP through `X-Forwarded-For`. For Vercel rewrite to Render, **start at 1** (fail-safe: cannot be spoofed, worst case users share one limit) and raise to 2 only if the live check shows the limit is shared. The hop count cannot be known from the docs (Vercel overwrites `X-Forwarded-For`, Render appends to it; behaviour for rewrites to an external origin is not documented), so it is decided by a test on the live site (root README, check 5).
4. A blank `PORT=` or `TRUST_PROXY=` in `.env` (as copied from `.env.example`) now counts as unset, so the defaults apply instead of failing start-up.
3. `Frontend/Amazon-Clone/vercel.json` holds the rewrite to the deployed API (`https://amazon-clone-uo0j.onrender.com`, added 2026-12-12 after the Render deploy) and the fallback to `index.html` for react-router deep links. If the API URL changes, edit this file.

### Alternatives considered
- Express also serves the built frontend (one service; changes `app.js` and the build).
- Subdomains with a cookie `Domain` (needs a paid domain).
- Cross-site cookies (`SameSite=None`): weaker CSRF protection and blocked by Safari and by Chrome's third-party-cookie rules. Rejected under `CLAUDE.md` section 3 (do not loosen security to make it work).

### Consequences
- **Unverified until deployed:** the right hop count and that the cookie is set for the Vercel domain through the rewrite. Check both on the live site (root README, checks 4 and 5).
- Anyone calling the Render URL directly bypasses Vercel and can fake `X-Forwarded-For`, so the limit is a speed bump, not a guarantee.
- A wrong `TRUST_PROXY` either shares one limit across all users (too low) or lets clients fake their IP (too high).
- Tests (`app.test.js`): `X-Forwarded-For` is ignored at 0; each visitor is limited separately at 1; a bad value is rejected.

---

## DEC-036 — Reviews are stored on the server, one per person per product
- **Date:** 2026-12-10
- **Status:** Assumed (not confirmed)
- **Related task:** TASK-006
- **Supersedes:** DEC-026 (storage part)

### Decision
`Backend/src/models/Review.js` with a unique index on (product, user). `GET /api/products/:productId/reviews` is public; `PUT` needs sign-in, validates (stars 1-5 whole number, headline 3-80, text 10-1000, unknown fields rejected) and replaces the user's earlier review. The author name comes from the account, never from the request. Responses carry no email or user id. The frontend shows server reviews first, without "Verified Purchase", above the generated samples (DEC-016). If loading fails, the page says so.

### Consequences
- Reviews still do not change the product's average rating.
- "Verified purchase" is not checked against orders yet.

---

## DEC-035 — Orders are priced by the server; stock is taken atomically with a rollback
- **Date:** 2026-12-10
- **Status:** Accepted (owner chose "reduce stock atomically"); details Assumed
- **Related task:** TASK-006
- **Supersedes:** DEC-023 (client-built orders)

### Context
A client must never decide prices. Two buyers can race for the last unit, and a button can be pressed twice. Standalone MongoDB (the local install) has no multi-document transactions.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. Claim the cart atomically, take stock with conditional updates, roll back by hand on failure | Works on standalone MongoDB; no double orders; no overselling | A crash mid-way could leave stock taken without an order |
| B. MongoDB transactions | Cleaner guarantees | Needs a replica set, not what is installed |
| C. Do not reduce stock | Simplest | Same item sellable forever |

### Decision
Chose **A** in `Backend/src/routes/orders.js`. `POST /api/orders` accepts only `payment` and `address` (unknown fields are rejected). It:
1. **Claims the cart** with one atomic update (`findOneAndUpdate`, empty the cart, bump the version). Only one of two simultaneous requests gets the items; the other gets "cart is empty". The version bump makes a cart edit that is in flight retry.
2. Reads prices and titles from the database.
3. Takes stock per item with `updateOne({ stock >= qty }, $inc -qty)`.
4. Creates the order with the title and price as they were then.
5. On any failure: puts stock back, merges the claimed lines back into the cart (even for items that have since sold out, so the user can see why), and returns 409 or 400.

Address rules match the frontend form. Order ids are random (`OD` plus 12 hex) and only identify; access is by owner (another user's order is "not found"). Payment is still only a recorded choice, no card data.

### Consequences
- Tests cover double-submit (exactly one order), two buyers for the last unit (one order, stock put back for the loser, cart returned), price changes after ordering, and cross-user access.
- Residual risk: a server crash between taking stock and creating the order leaves stock reduced with no order and an emptied cart. Transactions (replica set) would remove this.

---

## DEC-034 — Cart and wish list live inside the user record
- **Date:** 2026-12-10
- **Status:** Assumed (not confirmed)
- **Related task:** TASK-006

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. Embedded arrays on `User` (`cart: [{productId, qty}]`, `wishlist: [productId]`) | One read, atomic updates, no extra collections | Document grows with the cart (capped at 100 lines) |
| B. Separate `Cart` and `Wishlist` collections | Tidy separation | More queries and indexes for little gain |

### Decision
Chose **A**. Cart changes read, change and save the user with Mongoose `optimisticConcurrency`; a simultaneous edit fails the save and is retried up to 3 times, then answers 409 (no change is silently lost; tested). The wish list uses `$addToSet` and `$pull`, which are atomic and safe to repeat. Limits: 10 per product or the stock, 100 cart lines, 100 wish-list items. Endpoints: `GET/POST /api/cart(/items)`, `PUT/DELETE /api/cart/items/:productId`, `GET /api/wishlist`, `PUT/DELETE /api/wishlist/:productId`. The cart stores no prices.

---

## DEC-033 — Signed-out visitors must sign in to use the cart, wish list and reviews
- **Date:** 2026-12-10
- **Status:** Accepted (owner chose this over a guest cart)
- **Related task:** TASK-006

### Decision
Pressing Add to cart, Buy Now, Add all, Wish List or Write a review while signed out sends the visitor to Sign in with the page as the return path (`useRequireSignIn`). The click is not replayed after sign-in. Alternative not built: a guest cart in the browser merged at sign-in (more code, more edge cases). This differs from Amazon.in, which allows guest carts.

---

## DEC-032 — The frontend uses the server as the source of truth
- **Date:** 2026-12-10
- **Status:** Accepted (owner chose "user data via the API, catalogue stays static"); details Assumed
- **Related task:** TASK-006
- **Supersedes:** DEC-021 (browser storage), DEC-022 (demo accounts); works with DEC-028

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. User data through the API; product catalogue stays in `products.js` | Much smaller change; product pages stay instant | Two copies of the catalogue until products also load from the API |
| B. Everything through the API, including products | One source | Touches nearly every page and test |

### Decision
Chose **A**. Files: `src/api/client.js` (`api()` with same-origin cookies, 10-second timeout, one `ApiError`, `formErrors()` for forms; no automatic retries, because repeating a cart or order request could apply it twice), `src/store/actions.js`, `src/store/StoreProvider.jsx`, `src/hooks/useRequireSignIn.js`, `src/components/WaitForSession.jsx`.
- At start the app asks `GET /api/auth/me`, then loads cart, wish list and orders. Pages that depend on the sign-in state wait for that answer (`WaitForSession`), so there is no early redirect or "empty cart" flash.
- Every change waits for the server and then replaces the local copy with the server's answer. Failures show in a banner (buttons) or beside the field (forms). A 401 during use signs the user out locally with "Your session has expired". An unreachable server shows a message and product browsing still works.
- In development Vite proxies `/api` to `http://localhost:4000` (`vite.config.js`), so the browser sees one origin and the cookie needs no CORS exception. A production deployment must serve both under one origin or add a reverse proxy.
- Removed: `localStorage` persistence, `sanitize`, the reducer actions and `utils/storage.js` and `utils/ids.js`. Their 23 tests (reducer 14, sanitize 9) were deleted because the code they tested no longer exists. Cross-tab sync was dropped; another tab sees changes after a reload.

### Consequences
- Tests use a small fake of the API (`src/test/fakeApi.js`) following the same contract. The real rules are tested in `Backend/`. The full stack was also driven in a real browser against MongoDB on 2026-12-10.
- Two catalogue copies exist (frontend `products.js`, database). Prices charged always come from the database.
- `/api/auth/me` returns 401 when nobody is signed in, so browsers log a red network line at start. Expected, not an error.

---

## DEC-031 — Seed script reuses the frontend's catalogue file
- **Date:** 2026-12-10
- **Status:** Assumed (not confirmed)
- **Related task:** TASK-005

### Context
The API needs the same 16 products the frontend shows.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. `Backend/scripts/seed.js` imports `Frontend/.../data/products.js` | One source of truth; no copy to drift | Backend reads a frontend file (read only, no code changes there) |
| B. Copy the data into `Backend/` | Backend stands alone | Two copies that can differ |

### Decision
Chose **A**. The seed upserts by `id`, so running it twice is safe. When the frontend reads from the API, the data should move into `Backend/` and the frontend file can go.

### Consequences
- Seed only works inside this repo layout. Test setup uses the same file.

---

## DEC-030 — Backend packages and test approach
- **Date:** 2026-12-10
- **Status:** Accepted (owner approved the package list in the plan)
- **Related task:** TASK-005

### Context
`CLAUDE.md` requires approval for dependencies and tests for behaviour.

### Decision
Runtime: `express` 5, `mongoose` 9, `argon2`, `zod` 4, `helmet`, `cors`, `express-rate-limit`, `jsonwebtoken`, `cookie-parser`. Dev: `vitest`, `supertest`, `mongodb-memory-server`. Each is current on npm with no deprecation notice; `npm audit` reports 0 vulnerabilities.

Tests run against an in-memory MongoDB (`mongodb-memory-server`), so they need no installed database and never touch real data. `argon2` and `mongodb-memory-server` have install scripts; `argon2` was checked to work (hash and verify).

### Alternatives considered
- `bcrypt` instead of `argon2` (also fine; argon2 is the newer recommendation).
- Testing against a real local MongoDB (needs an install, risks real data).

### Consequences
- The first test run downloads a MongoDB binary.
- **ESLint added 2026-12-11 (TASK-007):** `eslint`, `@eslint/js`, `globals` as dev dependencies, matching the frontend's major versions. `Backend/eslint.config.js` uses the recommended rules with Node globals; `npm run lint` is clean. One targeted `eslint-disable-next-line` sits on `errorHandler` in `src/middleware/errors.js`, because Express needs the unused 4th argument `next` to treat it as an error handler.

---

## DEC-029 — API shape, one error format, validation on every input
- **Date:** 2026-12-10
- **Status:** Assumed (not confirmed)
- **Related task:** TASK-005

### Decision
All routes sit under `/api`. Errors always look like `{ "error": { "code", "message" } }` (`fields` is added for validation errors). Statuses: 400 invalid input, 401 not signed in, 404 not found, 409 duplicate email, 429 rate limited, 500 unexpected (message is generic; the technical message goes to the log).

- `zod` checks every body and query. Bodies use `strictObject`, so unknown fields such as `isAdmin` are rejected.
- Product ids must match `^[1-9]\d{0,8}$` before any query.
- Search text is escaped before use in a regular expression, so `.*` matches literally.
- Body limit is 10 kb. Product lists are capped at 100.
- Express 5's default query parser ignores `q[$ne]=x`, and repeated keys become arrays that `zod` rejects, so operators cannot reach MongoDB (tested).
- Models use Mongoose schemas; no query is built from strings.

---

## DEC-028 — Auth: argon2 hashes, signed token in an httpOnly cookie
- **Date:** 2026-12-10
- **Status:** Assumed (not confirmed)
- **Related task:** TASK-005
- **Replaces:** DEC-022 (done in DEC-032)

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. JWT in an httpOnly, sameSite=lax cookie | Page scripts cannot read it; works with fetch `credentials: "include"` | Needs CORS with credentials; no server-side revoke |
| B. JWT in `localStorage` / bearer header | Simple | Any XSS can steal it |
| C. Server sessions in the database | Can revoke | More code and a sessions collection |

### Decision
Chose **A**. Token: HS256, 7 days, subject is the user id, secret from `JWT_SECRET` (at least 32 characters, checked at start-up). Cookie is `secure` in production. Passwords are hashed with argon2 (8 to 128 characters). Email is lower-cased and unique. Login gives the same message for an unknown email and a wrong password, and hashes a dummy value so timing is similar. Register and login allow 20 tries per IP per 15 minutes. Logout clears the cookie.

### Consequences
- Registering reveals whether an email exists (409). Accepted for usability; rate limited.
- A stolen token works until it expires (no revoke). Sessions in the database would fix this later.
- The frontend must call with `credentials: "include"` and be served from `CLIENT_ORIGIN`.
- CSRF: `sameSite=lax` plus JSON-only bodies. No state-changing GET routes exist.

---

## DEC-027 — Backend stack: Node, Express, MongoDB (Mongoose), plain JavaScript
- **Date:** 2026-12-10
- **Status:** Accepted (owner chose Express + MongoDB)
- **Related task:** TASK-005
- **Resolves:** the open stack question in DEC-019

### Options considered
Node + Express + PostgreSQL, Node + Express + SQLite (owner chose MongoDB).

### Decision
`Backend/` is an ES-module Node app: `src/app.js` builds the app from a config object, `src/server.js` starts it, `src/config.js` validates environment variables, `src/db.js` connects with a 5-second timeout. Secrets come only from environment variables; `.env.example` lists names without values. Server stops cleanly on SIGINT/SIGTERM. Plain JavaScript, matching the frontend (DEC-001; typing rule deviation stays).

### Consequences
- MongoDB must be installed or hosted before `npm start` works. Installed locally via Homebrew (`mongodb-community` 9.0.9) on 2026-12-10; this also upgraded Node to 26.15.0.

---

## DEC-026 — Product reviews are saved in the browser, one per person per product
- **Date:** 2026-12-10
- **Status:** Partly superseded by DEC-036 (reviews are now stored on the server; the form rules still apply)
- **Related task:** TASK-004
- **Updates:** DEC-025 (the review form is now built)

### Context
"Write a product review" did nothing.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. Save in the existing store (`reviews`), signed-in users only, one per person per product | Reuses DEC-021 and the demo accounts; no new dependency | Per browser only |
| B. Allow anonymous reviews | Fewer clicks | Spam, no owner to replace |
| C. Wait for the backend | No throwaway work | Button stays dead |

### Decision
Chose **A**. `ReviewForm` checks rating 1-5, headline (3+ chars) and body (10+ chars). `review/save` replaces the user's earlier review of that product. `sanitize` re-checks everything on load (cap 200). Signed-out users are sent to Sign in and back. User reviews show above the generated ones and are not marked "Verified Purchase". Text is shown as text, never as markup.

### Consequences
- Reviews do not change the product's average rating (still the static number).
- Follow-up: move to the backend with real purchase checks.

---

## DEC-025 — "Buy Now" adds and opens the cart; the review form is not built
- **Date:** 2026-12-10
- **Status:** Accepted (owner chose both)
- **Related task:** TASK-003

### Context
"Buy Now" and "Write a product review" were buttons that did nothing. The owner picked what to build from a list.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. Buy Now adds the item and opens the cart | Works without extra pages | One more click than a real "buy now" |
| B. Buy Now goes straight to checkout | Faster | Skips the chance to review the cart |
| C. Leave Buy Now disabled | No work | Dead button |
| D. Build the review form now | Complete feature | Not selected by the owner |

### Decision
Chose **A** for Buy Now (owner's choice). The review form was **not selected**, so it was not built.

### Why
- Follows the owner's answers exactly.

### Consequences
- The review form was built later, see DEC-026.

---

## DEC-024 — Navigation bar links open real listings, driven by one config
- **Date:** 2026-12-10
- **Status:** Accepted (owner chose "Working navigation"); structure Assumed
- **Related task:** TASK-003

### Context
The links in the dark bar under the header (Today's Deals, Mobiles, and so on) went nowhere.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. One config list (`sections`) and one page (`/c/:slug`) | Add a section by adding one line; the bar and the page share the data | Sections without products need a message |
| B. A separate page per link | Each page can differ | Ten near-identical files |
| C. Send every link to search | Tiny | Titles do not match the link, bad results |

### Decision
Chose **A**. `src/data/navigation.js` lists the sections. Today's Deals sorts by discount, Bestsellers by rating, Mobiles and Electronics filter by category. Grocery, Coupons, Amazon Pay, Gift Cards, Prime and Customer Service have no products in the demo, so they show "This section isn't available in the demo yet". An unknown slug shows "Page not found". "All" opens the full product list.

### Why
- Least code and no dead links.

### Consequences
- Six links lead to an honest "not available" page, not to content.

---

## DEC-023 — Checkout and orders
- **Date:** 2026-12-10
- **Status:** Partly superseded by DEC-035 (orders are now built and priced by the server; the form rules, no card data and owner-only access still apply)
- **Related task:** TASK-003

### Context
The owner wanted checkout, an orders page and an account page. There is no backend and no payment provider.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. Collect card details in the form | Looks complete | Card numbers must never be handled without a payment provider and compliance |
| B. Record only the chosen method (Cash on Delivery, UPI, Card); no card fields | Safe; shows the flow | Nothing is really paid |
| C. Skip payment entirely | Smallest | Does not look like checkout |

### Decision
Chose **B**. `src/pages/Checkout.jsx` validates a delivery address (Indian mobile `^[6-9]\d{9}$`, 6-digit pincode, and so on), shows the order summary, and on submit builds an order and clears the cart. The order keeps each item's **price at the time of ordering**. Orders belong to the signed-in email. `/checkout`, `/orders` and `/orders/:id` need sign-in (`RequireAuth`). A user can open only their own orders; another user's order id shows "Order not found". The order page shows a "placed" banner only right after checkout. Orders are saved in the browser (DEC-021).

### Why
- Storing the price at order time keeps order history correct if prices change.
- Never collecting card data avoids the biggest security risk.

### Consequences
- No real payment. The checkout page says so.
- Follow-up: replace with a payment provider and server-side orders when the backend exists. Order ids are made in the browser and are not secure identifiers.

---

## DEC-022 — Demo accounts without password storage
- **Date:** 2026-12-10
- **Status:** Superseded by DEC-028 and DEC-032
- **Related task:** TASK-003

### Context
The owner wanted Register and Account pages. There is no server to check a password.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. Save the password in the browser | "Real" login | Passwords stored in readable form are a serious security fault |
| B. Save a hash of the password in the browser | Harder to read | Still insecure in the browser; needs async crypto; gives a false sense of safety |
| C. Never save passwords. Save only name and email. Check the password's format and length only. | Nothing secret is stored | Sign-in does not prove who you are |

### Decision
Chose **C**. `Register` keeps `{ name, email }`. `Login` signs in when the email matches a saved account, and the password is only checked for length (8 or more). Both forms say this on screen ("Demo mode"). Email is lower-cased so `Asha@Example.com` and `asha@example.com` are the same account. The "return to" path after sign-in must start with `/` and not `//`, so a crafted link cannot send people to another site.

### Why
- No secret is stored, so there is nothing to leak. This follows the security rules in `CLAUDE.md` section 3.

### Consequences
- Anyone using this browser can sign in as any saved email. It is for demonstration only.
- Follow-up: real authentication on the backend. Client checks never replace server checks.

---

## DEC-021 — App state in one reducer, saved in the browser, checked when read
- **Date:** 2026-12-10
- **Status:** Superseded by DEC-032 (was: Assumed; limits Accepted)
- **Related task:** TASK-003

### Context
The cart, wish list, accounts and orders must survive a refresh and work without a backend. `Backend/` does not exist yet (DEC-019).

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. React Context + `useReducer`, saved to `localStorage` | No new runtime dependency; the reducer is a pure function and easy to test | Hand-written persistence |
| B. A state library (Redux, Zustand) | Popular | New dependency, needs approval |
| C. One context per feature | Smaller pieces | Four providers and four storage keys to keep in step |
| D. Save product prices in the cart | Simple | Prices could go stale or be edited in storage |

### Decision
Chose **A**. Files: `src/store/reducer.js` (pure; ids and dates arrive inside actions), `selectors.js`, `sanitize.js`, `StoreProvider.jsx`, `context.js`, `useStore.js`, and `src/utils/storage.js`. Everything is saved under one key, `amazon-clone:v1`. The cart stores only `{ id, qty }`; prices always come from the catalogue.

Safety rules:
- **Everything read back from storage is validated by `sanitize`.** Bad JSON, unknown product ids, non-integer or huge quantities, duplicate lines, broken orders and bad emails are dropped. A tampered quantity is cut to the limit.
- **Limits:** at most 10 of one product, and never more than the stock. Lists are capped (100 cart lines, 50 orders, 20 accounts).
- **Storage failure** (private mode, full storage): the app keeps working in memory and shows a warning bar. This uses `useSyncExternalStore`, because React's lint rule rejects setting state inside an effect.
- **Other tabs:** a `storage` event reloads the state so two open tabs agree. Tested: adding in one tab updates the other.

### Why
- No dependency, and the logic that matters is plain functions covered by tests.
- Reading storage defensively matters because anyone can edit it by hand.

### Consequences
- Data is per browser and not secure. `utils/storage.js` is the one place to swap for API calls later.
- Negative: the 10-per-product cap is a rule invented here, not a requirement.

---

## DEC-020 — Test tooling: Vitest, React Testing Library, jsdom
- **Date:** 2026-12-10
- **Status:** Accepted (owner approved adding the packages)
- **Related task:** TASK-003
- **Resolves:** DEC-018

### Context
`CLAUDE.md` requires tests for behaviour changes, and new dependencies need approval. The owner approved Vitest, React Testing Library and jsdom as dev dependencies.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. Vitest + React Testing Library + jsdom | Same tool chain as Vite; fast; tests user-visible behaviour | Needs `@testing-library/dom` too (a required peer package) |
| B. Playwright test files | Real browser | Heavier and slower |
| C. Manual checks | Nothing to install | Not repeatable |

### Decision
Chose **A**. Installed as dev dependencies only: `vitest`, `jsdom`, `@testing-library/react`, and `@testing-library/dom` (required by the React library; it was not on the approved list, so it is flagged here). Run with `npm test`. `vite.config.js` has `test: { environment: 'jsdom' }`. Tests sit next to the code as `*.test.js(x)`. No `jest-dom` or `user-event` were added.

### Why
- Keeps one build tool and adds nothing to the shipped app.

### Consequences
- 51 tests: reducer (14), stored-data validation (9), helpers and data (11), and 17 whole-app flows through a memory router (cart, saved data, accounts, checkout, wish list, navigation, not-found).
- The tests found real bugs while being written (see the TASK-003 worklog entry).
- Still not covered by code tests: layout and appearance, and the real image host. These were checked by hand in a browser.

---

## DEC-019 — Backend code and data go in a separate `Backend/` folder
- **Date:** 2026-12-10
- **Status:** Accepted (stated by the owner)
- **Related task:** TASK-002

### Context
The project is frontend only. A backend is planned. The owner said it will be created in a new folder called `Backend`, and that everything related to the backend will be stored there.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. `Backend/` next to `Frontend/` | Clear split; each side has its own `package.json` and dependencies; can be deployed separately | Two projects to run |
| B. Backend code inside `Frontend/Amazon-Clone/` | One folder | Mixes server and browser code and dependencies |
| C. One combined app (for example a full-stack framework) | One deploy | Not what the owner chose; changes the whole stack |

### Decision
Chose **A**, the owner's choice. The folder is **not created yet**. It will be created when the backend work starts.

### Why
- It was the owner's instruction.
- Keeping server code, database setup and server-only secrets out of the frontend folder is safer: nothing in `Frontend/` can leak a server secret.

### Consequences
- Anything the backend needs (API code, database models, migrations, environment examples, server tests) belongs in `Backend/`. Nothing backend-related goes in `Frontend/`.
- The frontend will talk to it only over HTTP. Until then the frontend keeps using sample data in `src/data/` and the browser's `localStorage` for anything that must be remembered (DEC-016 and the planned cart).
- `CLAUDE.md` section 1 and `ARCHITECTURE.md` now name the planned folder.
- Follow-up: pick the backend stack and database when that phase starts. That will be a new decision. Node/Express with MongoDB was only suggested earlier, not decided.

```mermaid
flowchart LR
    Root["Amazon Clone/"] --> FE["Frontend/Amazon-Clone/ (built)"]
    Root --> BE["Backend/ (planned, not created)"]
    Root --> DOCS["docs/"]
    FE -->|"HTTP API, later"| BE
```

---

## DEC-018 — No automated tests yet
- **Date:** 2026-12-10 (backfilled)
- **Status:** Superseded by DEC-020
- **Related task:** TASK-001

### Context
`CLAUDE.md` section 5 says every behaviour change needs tests and that tests must pass before work is reported done. The project has no test runner. Adding one means a new dependency, which section 3 says needs approval.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. Add Vitest + React Testing Library (+ jsdom) | Fits Vite, fast, standard for React | 3 or 4 new dev dependencies, needs approval |
| B. Add Playwright test files | Real browser, matches the manual checks already done | Heavier install, slower |
| C. Keep manual browser checks only | Nothing new to install | Nothing repeatable, regressions can slip in |

### Decision
**Not decided.** Until approved, behaviour has been checked by hand with scripted browser runs (Playwright through the assistant's browser tool, not stored in the repo) plus `npm run lint` and `npm run build`.

### Why
- Dependencies need approval (`CLAUDE.md` section 3), so none were added.

### Consequences
- Negative: no repeatable test suite. This is a **Deviation** from section 5.
- Follow-up needed: owner to choose A, B or C. Recommended: A.

---

## DEC-017 — Where the rules and docs live
- **Date:** 2026-12-10 (backfilled)
- **Status:** Assumed (not confirmed)
- **Related task:** TASK-001

### Context
The owner asked for `CLAUDE.md` and `DOC_TEMPLATES.md` to be added "to the project". The project has a `Frontend/` folder, and a backend may follow. The git root is the home folder, not the project.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. `Amazon Clone/` (project root) | Covers frontend and a future backend; Claude finds it from any sub-folder | Not inside the app folder |
| B. `Frontend/Amazon-Clone/` | Next to `package.json` | Would not cover a future `Backend/` |
| C. Git root (`/Users/anshityagi`) | Real repo root | Would apply to every unrelated project in the home folder |

### Decision
Chose **A**: `Amazon Clone/CLAUDE.md` and `Amazon Clone/docs/`.

### Why
- One set of rules for the whole project, however it grows.
- C would wrongly apply these rules to unrelated work.

### Consequences
- `Key folders` in `CLAUDE.md` section 1 use the path `Frontend/Amazon-Clone/src/`.
- Section 1 placeholders were filled from facts in the repo. `Off-limits` was left exactly as written by the owner.

---

## DEC-016 — Sample reviews, M.R.P. and rating counts are generated
- **Date:** 2026-12-10 (backfilled)
- **Status:** Accepted (owner asked for fake reviews); generation method Assumed
- **Related task:** pre-dates the docs process

### Context
The owner asked for "some fake reviews" and recommendations on the product page, as Amazon has. The catalogue has no review data of its own.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. Use the 3 short reviews in DummyJSON ("Very pleased!") | Real sample data | Too short, uneven star mix, some contradict the product rating |
| B. Random reviews on every render | Looks varied | Page changes on each visit; hard to test |
| C. Deterministic templates keyed by product id and rating | Stable, readable, tied to the product's own rating | Reviews are repetitive across products |

### Decision
Chose **C** in `src/data/reviews.js`. `getReviews` returns 4 reviews per product. `ratingBreakdown` builds the 5-to-1 star percentages from the average. `ratingCount` derives a count from the id. The M.R.P. in `products.js` is computed from the price and a rounded discount plus 8 points, so it is invented.

### Why
- Deterministic output is stable and testable.
- Review stars follow the product's rating, so the page does not contradict itself.

### Consequences
- Negative: none of this is real customer data. This is a **Deviation** from the "no mock data" rule in `CLAUDE.md` section 5. The owner asked for it, but it has not been recorded as approved in writing until now.
- Review dates move with today's date.
- Follow-up: replace with real data when a backend exists.

---

## DEC-015 — Product page layout and what is deferred
- **Date:** 2026-12-10 (backfilled)
- **Status:** Accepted (layout, owner supplied screenshots); section split Assumed
- **Related task:** pre-dates the docs process

### Context
The owner shared screenshots of an Amazon product page and asked every product tap to look like it.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. Copy the page including the cart side panel and live buying | Closest match | Needs the cart (not built) |
| B. Same layout, cart actions visual only | Looks right now; cart can follow | Buttons do nothing yet |
| C. Simplify to image, price, button | Fewest lines | Does not match the request |

### Decision
Chose **B**. `Product.jsx` composes `Gallery`, `BuyBox`, `FrequentlyBought`, `Reviews` and a related-products `Row`. A sticky tab bar links to sections with plain `#anchor` links. "Add to cart", "Buy Now", "Add all to Cart" and "Write a product review" have no action yet.

### Why
- The cart is a separate planned phase (Phase 4).
- Components were split by job so each stays small and reusable (see DEC-003).

### Consequences
- Negative: dead buttons until the cart is built.
- Positive: `key={product.id}` on the page resets gallery, quantity and ticks when the product changes.
- Stock edge cases are handled in `BuyBox` (0, 1 to 5, and above 5).
- Follow-up: wire the buttons in Phase 4.

---

## DEC-014 — Sign-in form validates in the browser only
- **Date:** 2026-12-10 (backfilled)
- **Status:** Assumed (not confirmed)
- **Related task:** pre-dates the docs process

### Context
`/login` was needed as a page. There is no backend to sign in against.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. Empty page saying "coming soon" | Smallest | Says nothing about how the form will behave |
| B. Real form with checks, no request | Shows final UI; checks are reusable later | Does not sign anyone in |
| C. Fake sign-in that stores a pretend user | Feels complete | Looks like security but is not; stores data for no reason |

### Decision
Chose **B** in `src/pages/Login.jsx`. Email must match a simple pattern. Password must have 8 or more characters. `method="post"`, `noValidate`, `maxLength={128}`, `autoComplete` set. On valid input a notice says sign-in needs the backend.

### Why
- A password must never reach the URL, and `method="post"` guarantees that even if scripts fail.
- C would mislead users about security.

### Consequences
- Negative: the form does nothing real.
- Follow-up: server-side validation and real auth when the backend exists. Client checks are only a convenience, never the security control.

---

## DEC-013 — One `Notice` component for 404s, errors and empty states
- **Date:** 2026-12-10 (backfilled)
- **Status:** Assumed (not confirmed)
- **Related task:** pre-dates the docs process

### Context
The app needed a not-found page, a crash page, a "no results" page, an unknown-product page and an empty-cart page.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. A separate page per case | Each can be customised | Five near-identical files |
| B. One `Notice` component with title, message and button text | One place to fix or restyle | Less room for custom layouts |
| C. A class-based React error boundary | Classic approach | More code than the router's built-in option |

### Decision
Chose **B**, plus the router's `errorElement` (see DEC-009) that renders `Notice` for any rendering error. The catch-all route `*` also renders `Notice`.

### Why
- Fewest lines and one consistent look (owner's rule, DEC-003).
- The error page shows a plain message and no technical detail, which keeps stack traces away from users.

### Consequences
- Errors are not reported anywhere yet (the browser console only).
- Follow-up: add error reporting when there is a place to send it.

---

## DEC-012 — `Img` wrapper for every image
- **Date:** 2026-12-10 (backfilled)
- **Status:** Assumed (not confirmed)
- **Related task:** pre-dates the docs process

### Context
All photos come from a third-party host. If it is down or a file is missing, the page would show broken icons.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. Plain `<img>` everywhere | Simplest | Broken images, no lazy loading |
| B. `Img` component with fallback, `loading="lazy"`, `referrerPolicy="no-referrer"` | One place for all image rules | One extra component |
| C. Download all images into the repo | No outside dependency | Larger repo; licence unclear |

### Decision
Chose **B**, `src/components/Img.jsx`. A failed image is replaced by an inline SVG "Image unavailable". The handler checks the current source first so a failing fallback cannot loop.

### Why
- Tested by blocking the image host: every image showed the placeholder.
- No referrer is sent to the image host.

### Consequences
- Negative: no retry and no custom timeout. The browser default applies.

---

## DEC-011 — Search runs in the browser over title and category
- **Date:** 2026-12-10 (backfilled)
- **Status:** Assumed (not confirmed)
- **Related task:** pre-dates the docs process

### Context
The header search box needed to work. The catalogue is 16 items in memory.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. Filter in the browser | No server needed, instant | Will not scale to a large catalogue |
| B. Wait for a backend search API | Scales | Nothing works until the backend exists |

### Decision
Chose **A** in `src/pages/Search.jsx`. The term is trimmed, cut to 100 characters and compared in lower case against `title + category`. The term is shown only as React text. The form in `Navbar.jsx` sends users home when the term is blank, and URL-encodes the term otherwise.

### Why
- Category matching makes the breadcrumb category link useful.
- Tested with HTML in the term, 500-character terms, blank terms and no-match terms.

### Consequences
- Follow-up: replace with a server search when a backend exists. The input limits stay useful there.

---

## DEC-010 — Product ids are matched as exact strings
- **Date:** 2026-12-10 (backfilled)
- **Status:** Assumed (not confirmed)
- **Related task:** pre-dates the docs process

### Context
`/product/:id` takes text from the URL. Converting it to a number would let values like `1abc`, `01` or `1.0` open product 1.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. `Number(id)` or `parseInt` | Familiar | Accepts `1.0`, `01`, `1abc` (parseInt) |
| B. Compare `String(p.id) === id` | Only the canonical form matches | Will need a change if ids become non-numeric |

### Decision
Chose **B** in `src/pages/Product.jsx`.

### Why
- Strict matching means one URL per product and no surprise matches.
- Tested with `999`, `abc`, `1abc`, `01`, `1.0`, `-1`, `%00` and a `<script>` string. All show "Product not found".

### Consequences
- Positive: simple, safe.

---

## DEC-009 — `react-router-dom` v7 with `createBrowserRouter`
- **Date:** 2026-12-10 (backfilled)
- **Status:** Accepted (installing the router was in the approved Phase 3 plan); the data-router style is Assumed
- **Related task:** pre-dates the docs process

### Context
The app needed several pages with real URLs. `CLAUDE.md` section 3 says new dependencies need approval. The router was named in the phase plan the owner approved by asking to build the pages first.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. `BrowserRouter` + `<Routes>` | The classic style | No `errorElement`; `ScrollRestoration` needs a data router |
| B. `createBrowserRouter` + `RouterProvider` | Built-in error page and scroll restore | Slightly newer style |
| C. No router, switch pages with state | No dependency | No URLs, no back button, no links to share |

### Decision
Chose **B**. Routes are in `src/router.jsx`; `App.jsx` is the layout with `<Outlet />` and `<ScrollRestoration />`. Version `^7.18.7`. `npm audit` found 0 vulnerabilities.

### Why
- The error page (DEC-013) and scroll restore come free.
- C would not meet the goal of a multi-page app.

### Consequences
- Production hosting needs a "send every path to `index.html`" rule so a refresh on `/product/3` does not 404. The dev server already does this.
- Plain `#anchor` links on the product page work with scroll restore (tested).

---

## DEC-008 — Scroll rows: arrows on both sides, auto-scroll on the coloured row only
- **Date:** 2026-12-09 (backfilled)
- **Status:** Accepted (arrows and 5-second auto-scroll requested); pause-on-hover and reduced-motion handling Assumed
- **Related task:** pre-dates the docs process

### Context
The owner asked for a left arrow once a row is scrolled, and for the coloured card row to scroll by itself every 5 seconds.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. Auto-scroll with no pause | Simplest | Moves while the user is about to click; ignores motion settings |
| B. Pause on hover, skip when the user prefers reduced motion, loop back at the end | Safer for users | A few more lines |
| C. A carousel library | Many features | New dependency |

### Decision
Chose **B** in `src/components/Row.jsx`, switched on by the `autoplay` prop (only the coloured row sets it). One 5-second `setInterval`, cleared on unmount. Arrow visibility comes from scroll position.

### Why
- A timer with an exit (cleanup), no timeouts needed. Matches the loop rules in `CLAUDE.md` section 4.
- Measured: the row moved on each 5-second tick and returned to the start at the end.

### Consequences
- Positive: no dependency.
- Negative: the 5-second value is fixed in code.

---

## DEC-007 — Backdrop patterns drawn in CSS, one per colour
- **Date:** 2026-12-09 (backfilled)
- **Status:** Accepted (owner asked for a different backdrop per colour); technique Assumed
- **Related task:** pre-dates the docs process

### Context
The orange, red and purple cards looked empty. The owner asked for backdrops, then for a different one per colour, and for 2 or 3 more coloured cards.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. Image files per card | Any design | Extra files, slower, off-brand risk |
| B. CSS gradients via a custom property on a `::before` layer | No files; new colour needs one rule | CSS-only patterns have limits |
| C. SVG inline per card | Very flexible | More markup |

### Decision
Chose **B**. `Card` sets `data-pattern`; `App.css` defines `--pattern` and `--size` per pattern (sunburst, dots, rings, grid, checks, scallops, crosshatch). Single-product coloured cards also get a larger product with a glow.

### Why
- Zero new files and tiny code.
- The inline style uses `backgroundColor` and not the `background` shorthand, because the shorthand would wipe the pattern.

### Consequences
- Adding a coloured card needs a colour, a pattern name and, for a new look, one CSS rule.

---

## DEC-006 — Home page follows the Amazon.in layout
- **Date:** 2026-12-09 (backfilled)
- **Status:** Accepted (owner supplied a screenshot and asked for the same look)
- **Related task:** pre-dates the docs process

### Context
The owner wanted the clone to look like the Amazon.in home page.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. Reuse Amazon's logo and artwork | Exact look | Copies the real company's assets |
| B. Same layout, own text logo and own gradients/patterns, product photos from the sample catalogue | Safe to share; the structure matches | Not pixel-identical |

### Decision
Chose **B**. `Navbar.jsx` (two bars), `Home.jsx` (hero banner link, coloured promo row, "Keep shopping" row, deals row, product grid). The logo is plain text. Nav labels such as "Deliver to / India" are generic.

### Why
- Layout and behaviour are what a learning clone needs. Copying brand assets is unnecessary.

### Consequences
- Several header links (Today's Deals, Mobiles and so on, "Returns & Orders") are not links yet.

---

## DEC-005 — Catalogue from a DummyJSON snapshot, in rupees
- **Date:** 2026-12-09 (backfilled)
- **Status:** Accepted (owner asked for matching images and rupee prices); data source choice Assumed
- **Related task:** pre-dates the docs process

### Context
The owner asked for 10 to 20 fake products with free image URLs, then for images that match the product name and prices in Indian rupees. Later the product page needed descriptions, extra photos, stock and policies.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. `picsum.photos` random photos | Free, simple | Photos do not match the product. Rejected by the owner. |
| B. `loremflickr.com` keyword photos | Free, keyword-based | Returned HTTP 500 when tested |
| C. Unsplash photo URLs | Good photos | Could not verify the photo ids |
| D. DummyJSON photos and fields, copied into `products.js` once | Photos match titles; real descriptions, stock, policies; free, no key | Limited to products DummyJSON has; prices and ratings still invented |
| E. Call the DummyJSON API at runtime | Always fresh | Loading and error states, depends on the network, flaky |

### Decision
Chose **D**. The product list was rebuilt around items DummyJSON actually has (for example a keyboard was dropped because it has none). Prices are rough Indian market prices written by hand. Ratings are DummyJSON's, clamped to 3.3 to 4.8. The 53 image URLs were checked and all returned HTTP 200.

### Why
- Matching photos were a direct request.
- No runtime dependency means no loading spinner and no API failure to handle.

### Consequences
- **Deviation:** `CLAUDE.md` section 5 says no mock data unless approved. The owner asked for fake products, so this is treated as approved; recorded here so it is explicit.
- The data file is long (about 270 lines). It was generated by a one-off script that is not kept in the repo.
- Follow-up: replace with a real catalogue from a backend.

---

## DEC-004 — Plain CSS in one stylesheet
- **Date:** 2026-12-09 (backfilled)
- **Status:** Assumed (not confirmed)
- **Related task:** pre-dates the docs process

### Context
Styling was needed for many components. The owner asked for the fewest lines and no repeated elements.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. One CSS file (`App.css`) plus a small reset (`index.css`) | No dependency, least code | One file grows long |
| B. A CSS file per component | Easy to find styles | More files, more imports |
| C. Tailwind or a styled-components library | Popular | New dependency, a different style of working |

### Decision
Chose **A**. The Vite starter's demo CSS was removed from `index.css` because its `#root { width: 1126px }` rule squeezed the app into a narrow column (found when the owner reported the page was not laptop-sized).

### Why
- No dependency to approve (section 3 of `CLAUDE.md`).
- Class names are shared across components (`.btn`, `.card`, `.promo`).

### Consequences
- Negative: `App.css` is now large. Split it if it keeps growing.

---

## DEC-003 — Reuse components first, write the fewest lines
- **Date:** 2026-12-09 (backfilled)
- **Status:** Accepted (stated by the owner as a standing rule)
- **Related task:** pre-dates the docs process

### Context
The owner asked for minimal lines and said to reuse a component, page or element instead of creating new ones each time.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. A new component for every block | Easy to reason about each | Duplicated markup and styles |
| B. A small set of generic parts reused everywhere | Less code, consistent look | Generic parts need careful props |

### Decision
Chose **B**. Examples: `Card` (all promo and deal cards), `Row` (all three scroll rows and the related-products row), `NavItem`, `Notice`, `Img`, `Stars`, `ProductGrid`. Navigation items and offers are arrays rendered with `map`.

### Why
- It is the owner's explicit rule.

### Consequences
- Generic props such as `Card`'s `bg`, `pattern` and `items` control different looks. Adding a variant is a data change, not new markup.

---

## DEC-002 — Build the frontend first, in phases
- **Date:** 2026-12-09 (backfilled)
- **Status:** Accepted (owner followed the phase plan and asked to finish the pages first)
- **Related task:** pre-dates the docs process

### Context
The owner asked for step-by-step guidance to build an Amazon clone from scratch.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. Build frontend and backend together | One pass | Harder for a beginner to test |
| B. Frontend with static data first, then router, cart, backend | Always something visible to check | Static data is replaced later |

### Decision
Chose **B**. Plan: setup, static UI, routing, cart, backend, checkout and polish, deploy. Done so far: setup, static UI, routing and pages. Next: cart.

### Why
- Each phase can be seen and checked in the browser before the next starts.

### Consequences
- The data layer is temporary. Replacing `src/data/*` with API calls is the expected change in the backend phase.
- A Node, Express and MongoDB backend was **suggested**, not decided.

---

## DEC-001 — React + Vite in JavaScript
- **Date:** 2026-12-08 (backfilled)
- **Status:** Accepted (the owner picked React and JavaScript in the Vite setup prompts, with ESLint)
- **Related task:** pre-dates the docs process

### Context
A frontend tool and language had to be chosen when the project was created with `npm create vite`.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. React + JavaScript | Fewer concepts for a beginner | No compile-time type checking |
| B. React + TypeScript | Catches many mistakes early | More to learn up front |
| C. Another framework | Different strengths | Not what the owner chose |

### Decision
Chose **A** (the owner's choice). Stack: React 19, Vite 8, ESLint 10.

### Why
- It was the owner's selection at project creation.

### Consequences
- **Deviation:** `CLAUDE.md` section 5 asks for strict typing (TypeScript `strict`). The project is JavaScript, so that rule cannot apply as written. Lint is the only static check.
- Follow-up: the owner may want to move to TypeScript. That would be a new decision.
