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

## DEC-026 — Product reviews are saved in the browser, one per person per product
- **Date:** 2026-12-10
- **Status:** Accepted (owner asked to fix the open "review button" item); details Assumed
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
- **Status:** Accepted (owner chose "Checkout flow" and "Orders, Register, Account"); details Assumed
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
- **Status:** Assumed (not confirmed)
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
- **Status:** Assumed (not confirmed); limits Accepted (owner asked for saving across refreshes)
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
