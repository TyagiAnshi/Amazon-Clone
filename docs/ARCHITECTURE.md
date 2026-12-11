# Architecture
_Last updated: 2026-12-10 (TASK-006)_

> Backfilled from the code on 2026-12-10. The git repository has no history for this project (see section 8), so everything here comes from reading the code and the build sessions. Anything inferred and not confirmed by the owner is marked **Assumed**.

## 1. System overview

A single-page web app that imitates the Amazon.in storefront. The React app talks to an Express + MongoDB API in `Backend/` (DEC-032). Accounts, cart, wish list, orders and user reviews live on the server. The product catalogue used for display is still a static JavaScript file in the frontend, and the server holds its own copy (loaded by the seed script) for prices and stock. Product photos are loaded from a public image host.

| Area | Status |
|---|---|
| Home, product, search, section pages, 404 | Built (catalogue loaded from the API, DEC-051) |
| Register, sign-in, account, cart, wish list, checkout, orders, reviews | Built, backed by the API (DEC-028, DEC-032 to DEC-036) |
| Backend API | Built in `Backend/`; run against MongoDB 9.0.9 and driven from a real browser on 2026-12-10 |
| Real payments; refresh tokens or session revoke | Not built |
| Frontend reading products from the API (bundled file as fallback, DEC-051) | Built |

```mermaid
flowchart LR
    U["User / Browser"] --> SPA["React SPA (Vite)"]
    SPA --> DATA["Static data: products.js, reviews.js"]
    SPA -->|"image requests"| CDN["cdn.dummyjson.com (product photos)"]
    SPA -->|"/api (Vite proxy in dev), cookie"| API["Express API (Backend/)"]
    API --> DB[("MongoDB: users, products, orders, reviews")]
```

## 2. Components

Source root: `Frontend/Amazon-Clone/src/`

### Entry and routing
| Component | Responsibility | Location |
|---|---|---|
| `main.jsx` | Mounts the app with `RouterProvider` | `src/main.jsx` |
| `router` | Route table (`routes` is exported for tests); root error page; 404 route | `src/router.jsx` |
| `App` | Shared layout: `Navbar`, save-failed warning, current page (`Outlet`), footer, scroll restore | `src/App.jsx` |
| `StoreProvider` | Holds the signed-in user, cart, wish list and orders; loads them from the API at start | `src/store/StoreProvider.jsx` |

### Routes
| URL | Page | Notes |
|---|---|---|
| `/` | `Home` | Hero banner, coloured promo row (auto-scrolls), "Keep shopping" row, deals row, product grid |
| `/product/:id` | `Product` | Amazon-style product page. Unknown id shows "Product not found". |
| `/search?q=` | `Search` | Filters products by title and category. Empty query lists everything. |
| `/c/:slug` | `Collection` | Section page from `src/data/navigation.js` (DEC-024). A section with `to` (Grocery, Coupons, Amazon Pay, Customer Service) redirects to its own page (DEC-042) |
| `/amazon-pay` | `AmazonPay` | Wallet for a signed-in shopper (balance, add money, statement, DEC-054) plus look-alike tiles from `src/data/amazonPay.js` that say "isn’t available in the demo yet" |
| `/customer-service` | `CustomerService` | Greeting, latest order card, the user's orders in tabs with Load more, searchable help topics from `src/data/help.js`. Needs no sign-in to open; order parts ask to sign in (DEC-040) |
| `/coupons` | `Coupons` | Products with a sample coupon (`src/data/coupons.js`), a left filter sidebar (department, reviews, price and discount sliders work; the pasted gift-card groups from `src/data/couponFilters.js` are shown disabled), filters in `src/utils/productFilter.js` (DEC-041). The coupon (`coupon`, `couponEnds` in the catalogue) is charged at checkout by the server, once per shopper per product until it ends (`Backend/src/rules.js`, DEC-043, DEC-044) |
| `/grocery` | `Grocery` | Category tree, tiles, banner and rows; category (`?type=`), reviews, price, discount and coupon filters work, other groups are disabled (DEC-042) |
| `/cart` | `Cart` | Lines, quantity, remove, subtotal, checkout link |
| `/wishlist` | `Wishlist` | Saved products |
| `/login`, `/register` | `Login`, `Register` | Call the API; the server hashes passwords (DEC-028) |
| `/account` | `Account` | Hello page: quick links, order cards, shopping list, default address, sign-out. Redirects itself when signed out (DEC-046) |
| `/addresses` | `Addresses` | Saved delivery addresses: add, set default, remove (behind `RequireAuth`, DEC-046) |
| `/checkout`, `/orders`, `/orders/:id` | `Checkout`, `Orders`, `OrderDetail` | Behind `RequireAuth` (DEC-023). Only the owner opens an order. |
| anything else | `Notice` | "Page not found" |

### Shared UI components (`src/components/`)
| Component | Responsibility |
|---|---|
| `Navbar` (+ inner `NavItem`) | Header: logo, delivery, search form, account, orders, cart link, sub-navigation bar |
| `Row` | Horizontal scroller. Left/right arrows appear only when there is more to scroll. Optional 5-second auto-scroll. |
| `Card` | Promo/deal card (title, optional colour and backdrop, 1 to 4 product thumbnails as links) |
| `ProductCard`, `ProductGrid` | Product tile and the grid of tiles |
| `Gallery` | Product photo viewer with thumbnails |
| `BuyBox` | Price, delivery dates, stock message, quantity, buttons |
| `FrequentlyBought` | "Bought together" picker with a running total |
| `Reviews` | Rating summary bars and the review list |
| `Stars` | Star rating display (clamps to 0 to 5) |
| `Img` | `<img>` wrapper: lazy loading, no referrer, placeholder on load error |
| `Notice` | Full-page message used for 404, errors and empty states |
| `CartLine`, `CartSidebar` | Cart row (quantity, remove) and the cart strip on the right of every shopping page (DEC-039). `App.jsx` lays it out next to the page in `.page` / `.page-main`; it hides itself on `/cart`, `/checkout`, `/login`, `/register` and when the cart is empty |
| `ReviewForm` | Rating, headline and text form; saves through the API |
| `Field`, `AuthForm` | Labelled input with error; shared sign-in/register form |
| `RequireAuth`, `WaitForSession` | Layout routes: wait for the server to say who is signed in, then send signed-out users to `/login` and back |

### Data, helpers, styles
| Item | Responsibility | Location |
|---|---|---|
| `products` | The 16-product catalogue plus derived fields (`id`, `image`, `gallery`) | `src/data/products.js` |
| `getReviews`, `ratingBreakdown`, `ratingCount` | Generated sample reviews and rating numbers (deterministic per product) | `src/data/reviews.js` |
| `formatPrice` | Formats rupees with Indian digit grouping | `src/utils/formatPrice.js` |
| `usePageTitle`, `useReturnPath` | Tab title; safe "go back after sign-in" path | `src/hooks/` |
| `store/*` | `actions` (API calls and failure handling), `selectors`, context, `useStore` | `src/store/` |
| `api/client.js` | `api()` fetch wrapper, `ApiError`, `formErrors()` | `src/api/` |
| `validate`, `pricing`, `formatDate`, `formatPrice` | Form checks, discount and stock limits, dates, prices | `src/utils/` |
| Tests | 37 tests (`npm test`): 26 page flows against a fake of the API (`src/test/fakeApi.js`) and 11 helper/data tests | `src/` |
| Styles | `index.css` is a small reset. `App.css` holds all component styles. | `src/index.css`, `src/App.css` |

## 2b. Backend (`Backend/`)
| File | Responsibility |
|---|---|
| `src/server.js` | Loads config, connects to MongoDB, listens, shuts down cleanly |
| `src/app.js` | Builds the Express app: helmet, CORS allow-list, 10 kb JSON limit, cookies, routes, error handler |
| `src/config.js` | Validates environment variables with `zod`; names bad ones, never prints values |
| `src/routes/auth.js` | `POST /api/auth/register`, `/login`, `/logout`; `GET /api/auth/me` |
| `src/routes/products.js` | `GET /api/products?q=&category=`, `GET /api/products/:id` |
| `src/routes/cart.js` | `GET /api/cart`, `POST /api/cart/items` (add one or many), `PUT` and `DELETE /api/cart/items/:productId` |
| `src/routes/wishlist.js` | `GET /api/wishlist`, `PUT` and `DELETE /api/wishlist/:productId` |
| `src/routes/addresses.js` | `GET`, `POST /api/addresses`, `PUT /api/addresses/:id/default`, `DELETE /api/addresses/:id` (saved delivery addresses, at most 10, DEC-046) |
| `src/routes/coupons.js`, `src/pricing.js`, `src/models/Coupon.js` | Promo codes: public list, `POST /api/coupons/check`, and the price and code checks shared with orders (DEC-053) |
| `src/routes/wallet.js`, `src/wallet.js`, `src/models/WalletTxn.js` | Amazon Pay wallet: balance on `User.balance`, atomic credit and debit, statement lines (DEC-054) |
| `src/routes/orders.js` | `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:id` and `POST /api/orders/:id/cancel` (owner only; cancel restores stock once, DEC-049) |
| `src/routes/reviews.js` | `GET` (public) and `PUT` (signed in) `/api/products/:productId/reviews` |
| `src/cart.js`, `src/rules.js` | Cart rules (caps, merge, concurrent-edit retry), shared limits and validators |
| `src/middleware/` | `auth.js` (token cookie, `requireAuth`), `errors.js` (`HttpError`, one error shape) |
| `src/models/` | `User` (hash hidden by default; embedded cart and wish list), `Product`, `Order`, `Review` |
| `scripts/seed.js` | Loads all 65 products (DEC-031; groceries DEC-038; phones, laptops and tablets DEC-039). Run with `npm run seed`. |
| `src/app.test.js`, `src/features.test.js` | 36 tests using an in-memory MongoDB |

```mermaid
sequenceDiagram
    actor C as Client
    participant A as Express app
    participant Z as zod
    participant DB as MongoDB
    C->>A: POST /api/auth/login {email, password}
    A->>A: rate limit, helmet, CORS, JSON limit
    A->>Z: validate body (strict)
    alt invalid
        A-->>C: 400 INVALID_INPUT
    else valid
        A->>DB: find user by email (with hash)
        A->>A: argon2 verify (dummy hash if no user)
        alt no user or wrong password
            A-->>C: 401 BAD_CREDENTIALS (same message)
        else ok
            A-->>C: 200 user + httpOnly token cookie
        end
    end
```

Data model on the server:
```mermaid
erDiagram
    USER ||--o{ ORDER : places
    USER ||--o{ REVIEW : writes
    PRODUCT ||--o{ REVIEW : "has"
    COUPON }o--o{ USER : "usedBy"
    COUPON ||--o{ ORDER : "applied to"
    USER { string name string email string passwordHash array cart array wishlist int balance }
    WALLETTXN { string kind string reason int amount int balanceAfter string orderId }
    PRODUCT { int id string title int price int mrp float rating string category int stock array gallery }
    ORDER { string orderId string payment object address array items string couponCode int codeOff }
    USER ||--o{ WALLETTXN : "statement"
    COUPON { string code int percent int maxOff int minOrder date expires array usedBy }
    REVIEW { int productId int stars string headline string body }
```
`USER.cart` is a list of `{productId, qty}` and `USER.wishlist` a list of product ids. `ORDER.items` keep the title and price at order time. `REVIEW` has a unique index on (product, user).

Environment variables: `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`, optional `PORT` (see `Backend/.env.example`).

## 3. Key flows

### 3.1 Search
```mermaid
sequenceDiagram
    actor User
    participant Nav as Navbar form
    participant R as Router
    participant S as Search page
    User->>Nav: Types text, presses Enter
    Nav->>Nav: Trim text
    alt text is empty
        Nav->>R: navigate to /
    else text present
        Nav->>R: navigate to /search?q=encoded text
        R->>S: Render Search
        S->>S: Trim, cut to 100 chars, lowercase
        S->>S: Filter products by title and category
        alt no matches
            S-->>User: "No results found" notice
        else matches
            S-->>User: Result count and product grid
        end
    end
```

### 3.2 Opening a product
```mermaid
sequenceDiagram
    actor User
    participant R as Router
    participant P as Product page
    participant D as products.js
    participant CDN as Image host
    User->>R: Opens /product/8
    R->>P: Render with id "8"
    P->>D: Find product where String(id) equals "8"
    alt not found
        P-->>User: "Product not found" notice
    else found
        P-->>User: Gallery, info, buy box, sections, reviews
        User->>CDN: Browser loads photos
        CDN-->>User: Image or network error
        Note over User,CDN: On error, Img swaps in an "Image unavailable" placeholder
    end
```

### 3.3 Coloured promo row auto-scroll
```mermaid
flowchart TD
    A["Every 5 seconds"] --> B{"Reduced motion on, or mouse over the row?"}
    B -- Yes --> A
    B -- No --> C{"At the far end?"}
    C -- Yes --> D["Scroll back to the start"]
    C -- No --> E["Scroll one card to the right"]
    D --> A
    E --> A
```
The timer is created only when the row has `autoplay` set and is cleared when the component unmounts.

## 4. Data model

The catalogue is read-only and lives in source files. User data is stored in the browser (section 5).

```mermaid
erDiagram
    PRODUCT ||--o{ REVIEW : "derived, 4 per product"
    PRODUCT {
        int id
        string title
        int price
        int mrp
        float rating
        string category
        string description
        string warranty
        string shipping
        string returns
        string sku
        int stock
        string dimensions
        string image
        array gallery
    }
    REVIEW {
        string name
        int stars
        string headline
        string body
        string date
    }
```
Prices are in Indian rupees. `REVIEW` rows are generated at render time by `getReviews` and are not stored. Review dates are relative to today.

## 5. State changes

### 5.1 App store
The server is the source of truth (DEC-032). The store holds a copy: `{ ready, problem, user, cart: [{id, qty}], wishlist, orders }`. Nothing is saved in the browser.

```mermaid
sequenceDiagram
    participant C as Component
    participant A as actions.js
    participant S as API
    participant P as StoreProvider state
    Note over P,S: at start
    P->>S: GET /auth/me
    alt signed in
        P->>S: GET /cart, /wishlist, /orders
        S-->>P: user, cart, wish list, orders
    else 401 (not signed in)
        P->>P: user stays empty
    end
    P->>P: ready = true
    Note over C,S: a change
    C->>A: add / setQty / remove / wish
    A->>S: request with cookie
    alt ok
        S-->>A: new cart or wish list
        A->>P: replace local copy, clear problem
    else 401
        A->>P: sign out locally, "session expired"
    else other error or no network
        A->>P: show problem banner, keep old data
    end
```
Forms (sign in, register, checkout, review) call `signIn`, `register`, `placeOrder`, `saveReview`, which throw, and show the message with `formErrors()` next to the field or above the button. Signed-out visitors who press a wish list or review button are sent to `/login` and back (`useRequireSignIn`, DEC-033). Cart buttons work for guests: the cart lives in `localStorage` (`store/guestCart.js`, ids and quantities only) and is merged into the account on sign-in (DEC-052).

### 5.2 Checkout
```mermaid
flowchart TD
    A["Cart"] --> B{"Signed in?"}
    B -- No --> L["/login, then back"]
    L --> C
    B -- Yes --> C["Checkout form"]
    C --> D{"Valid address and payment?"}
    D -- No --> C
    D -- Yes --> E["POST /api/orders: address + payment only"]
    E --> G{"Server: claim cart, price from database, take stock"}
    G -- refused --> H["Message shown, form kept, cart reloaded"]
    G -- ok --> F["/orders/:id with placed banner"]
```

### 5.3 Local component state

```mermaid
stateDiagram-v2
    [*] --> InStock
    [*] --> LowStock
    [*] --> Unavailable
    InStock: stock above 5, quantity 1 to 10
    LowStock: stock 1 to 5, "Only N left"
    Unavailable: stock 0, buttons disabled
```
Stock messages in `BuyBox` depend only on the product's `stock` number.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> HasErrors: Submit with invalid email or short password
    Idle --> LooksValid: Submit with valid values
    HasErrors --> HasErrors: Submit again, still invalid
    HasErrors --> LooksValid: Submit with valid values
    LooksValid --> HasErrors: Submit with invalid values
```
`LooksValid` only shows a notice. No request is sent.

Other local state (all components): gallery active image (`Gallery`), selected quantity (`BuyBox`), ticked items (`FrequentlyBought`), scroll edge flags (`Row`). The product page uses `key={product.id}` so this state resets when the product changes.

## 6. Security model
- **Auth:** argon2 password hashes, HS256 token in an httpOnly sameSite cookie, strict input validation, rate limit on register and login, CORS limited to `CLIENT_ORIGIN` (DEC-028, DEC-029).
- **Route guards in the frontend** (`RequireAuth`) are only for convenience. Every protected API route checks the cookie itself and denies by default.
- **Prices and stock** are always taken from the database, never from the browser (DEC-035). Orders are readable only by their owner. Review author names come from the account.
- **No card data** is ever collected (DEC-023).
- **Cookie and CORS:** in development the Vite proxy makes the API same-origin. In production the frontend host must forward `/api/*` to the API for the same effect (DEC-037). `TRUST_PROXY` tells Express how many proxies to trust so the sign-in rate limit sees each visitor's own IP.
- **Redirects:** the after-sign-in path must start with `/` and not `//`.
- **Secrets:** none in the code. The backend reads them from environment variables (`.env`, never committed).
- **Cross-site scripting:** all user-controlled text (search term, URL id) is rendered through React text nodes. There is no `dangerouslySetInnerHTML`. Tested with `<img src=x onerror=...>` as a search term and `<script>` as a product id.
- **Input limits:** search term is cut to 100 characters. Product id must match a catalogue id exactly as a string. Form fields have `maxLength`.
- **Credentials in URLs:** the sign-in form uses `method="post"` so a password can never end up in the address bar if scripting fails.
- **Images:** loaded with `referrerPolicy="no-referrer"` and lazy loading.
- **Dependencies:** `npm audit --omit=dev` reported 0 vulnerabilities on 2026-12-10.
- **Not set up (Assumed gaps):** no Content-Security-Policy header, no HTTPS or hosting config in the repo (the host provides HTTPS). Rate limiting exists only on register and sign-in.

## 7. External integrations
| Service | Purpose | Failure handling |
|---|---|---|
| `cdn.dummyjson.com` | Product photos (`thumbnail.webp`, `1.webp`, and so on). The file list was checked on 2026-12-10: 53 URLs returned HTTP 200. | `Img` replaces a failed image with an inline "Image unavailable" SVG. The browser's default timeout applies. No retry. |
| MongoDB | Users, products, orders and reviews for the backend | Connection timeout 5 seconds; start-up fails with a clear message if it cannot connect |
| Backend API (`/api`) | Everything about the signed-in user | `api()` times out after 10 seconds, turns every failure into one `ApiError` with a user-safe message, never retries automatically (a repeated cart or order request could apply twice) |
| `dummyjson.com/products` API | Used **once by hand** to copy descriptions, stock, warranty and similar fields into `products.js`. Not called by the app. | Not applicable at runtime |

## 8. Repository notes (Assumed, not confirmed)
- The git repository root is the home folder `/Users/anshityagi`, not this project. Its only commit is unrelated to this project. All project files are untracked. There is no project history to read.
- Cleaned up on 2026-12-10 (TASK-004): the stray root `package.json`, lock files, `node_modules/`, `Frontend/UI_Page`, the empty `src/context/` folder and `.playwright-mcp/` were deleted at the owner's request.
- Port `5173` on this machine belongs to a different project (CareerCrush). This app ran on `5174`.
