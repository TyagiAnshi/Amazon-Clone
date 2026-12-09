# Architecture
_Last updated: 2026-12-10 (TASK-003)_

> Backfilled from the code on 2026-12-10. The git repository has no history for this project (see section 8), so everything here comes from reading the code and the build sessions. Anything inferred and not confirmed by the owner is marked **Assumed**.

## 1. System overview

A single-page web app that imitates the Amazon.in storefront. It runs only in the browser. There is **no backend and no database**. Cart, wish list, demo accounts and orders are saved in the browser's `localStorage` (DEC-021). All product data is a static JavaScript file. Product photos are loaded from a public image host.

| Area | Status |
|---|---|
| Home, product, search, section pages, cart, wish list, checkout, orders, register, sign-in, account, 404 | Built (browser only) |
| Write a product review (signed-in, one per product) | Built (DEC-026) |
| Backend API, database, real sign-in, orders, payments | Not built. It will live in a new top-level `Backend/` folder next to `Frontend/` (DEC-019). The folder does not exist yet. The stack (a Node/Express + MongoDB backend was only **proposed**) is not decided. |

```mermaid
flowchart LR
    U["User / Browser"] --> SPA["React SPA (Vite)"]
    SPA --> DATA["Static data: products.js, reviews.js"]
    SPA <--> LS[("localStorage: amazon-clone:v1")]
    SPA -->|"image requests"| CDN["cdn.dummyjson.com (product photos)"]
    SPA -.->|"planned, not built"| API["Backend API (Backend/ folder)"]
    API -.-> DB[("Database")]
```

## 2. Components

Source root: `Frontend/Amazon-Clone/src/`

### Entry and routing
| Component | Responsibility | Location |
|---|---|---|
| `main.jsx` | Mounts the app with `RouterProvider` | `src/main.jsx` |
| `router` | Route table (`routes` is exported for tests); root error page; 404 route | `src/router.jsx` |
| `App` | Shared layout: `Navbar`, save-failed warning, current page (`Outlet`), footer, scroll restore | `src/App.jsx` |
| `StoreProvider` | Holds app state (section 5), saves it, syncs other tabs | `src/store/StoreProvider.jsx` |

### Routes
| URL | Page | Notes |
|---|---|---|
| `/` | `Home` | Hero banner, coloured promo row (auto-scrolls), "Keep shopping" row, deals row, product grid |
| `/product/:id` | `Product` | Amazon-style product page. Unknown id shows "Product not found". |
| `/search?q=` | `Search` | Filters products by title and category. Empty query lists everything. |
| `/c/:slug` | `Collection` | Section page from `src/data/navigation.js` (DEC-024) |
| `/cart` | `Cart` | Lines, quantity, remove, subtotal, checkout link |
| `/wishlist` | `Wishlist` | Saved products |
| `/login`, `/register` | `Login`, `Register` | Demo accounts, no passwords stored (DEC-022) |
| `/account` | `Account` | Profile and sign-out. Redirects itself when signed out. |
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
| `CartLine`, `CartSidebar` | Cart row (quantity, remove) and the product-page sidebar |
| `ReviewForm` | Rating, headline and text form; saves via `review/save` |
| `Field`, `AuthForm` | Labelled input with error; shared sign-in/register form |
| `RequireAuth` | Layout route that sends signed-out users to `/login` and back |

### Data, helpers, styles
| Item | Responsibility | Location |
|---|---|---|
| `products` | The 16-product catalogue plus derived fields (`id`, `image`, `gallery`) | `src/data/products.js` |
| `getReviews`, `ratingBreakdown`, `ratingCount` | Generated sample reviews and rating numbers (deterministic per product) | `src/data/reviews.js` |
| `formatPrice` | Formats rupees with Indian digit grouping | `src/utils/formatPrice.js` |
| `usePageTitle`, `useReturnPath` | Tab title; safe "go back after sign-in" path | `src/hooks/` |
| `store/*` | `reducer`, `selectors`, `sanitize`, context, `useStore` | `src/store/` |
| `validate`, `pricing`, `ids`, `formatDate`, `storage` | Form checks, discount and stock limits, order ids, dates, safe storage access | `src/utils/` |
| Tests | 55 tests (`npm test`), beside the code as `*.test.js(x)` | `src/` |
| Styles | `index.css` is a small reset. `App.css` holds all component styles. | `src/index.css`, `src/App.css` |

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
One reducer holds everything, saved under `amazon-clone:v1`. Data read back is validated by `sanitize` (DEC-021).

```mermaid
flowchart LR
    UI["Component"] -->|"dispatch(action)"| RED["reducer (pure)"]
    RED --> ST["state"]
    ST --> UI
    ST -->|"write on change"| LS[("localStorage")]
    LS -->|"load at start, storage event"| SAN["sanitize"]
    SAN --> ST
```

```mermaid
erDiagram
    STATE ||--o{ CART_LINE : cart
    STATE ||--o{ USER : users
    STATE ||--o{ ORDER : orders
    USER ||--o{ ORDER : "email"
    ORDER ||--|{ ORDER_ITEM : items
    CART_LINE { string id int qty }
    USER { string name string email }
    ORDER { string id string email string date string payment object address }
    ORDER_ITEM { string id int qty int price }
```
`STATE` also holds `reviews` (productId, email, name, stars, headline, body, date; one per person per product), `wishlist` (product ids) and `session` (signed-in email or null). Cart lines keep no price; order items keep the price at order time.

### 5.2 Checkout
```mermaid
flowchart TD
    A["Cart"] --> B{"Signed in?"}
    B -- No --> L["/login, then back"]
    L --> C
    B -- Yes --> C["Checkout form"]
    C --> D{"Valid address and payment?"}
    D -- No --> C
    D -- Yes --> E["placeOrder: snapshot prices, clear cart"]
    E --> F["/orders/:id with placed banner"]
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
- **Auth:** demo only (DEC-022). Only name and email are stored; passwords are format-checked and never saved. Protected pages use `RequireAuth`; this is not real security.
- **Stored data:** treated as untrusted. `sanitize` drops bad JSON, unknown ids, bad quantities and broken orders. No card data is ever collected (DEC-023).
- **Redirects:** the after-sign-in path must start with `/` and not `//`.
- **Secrets:** none in the code. No environment variables are used.
- **Cross-site scripting:** all user-controlled text (search term, URL id) is rendered through React text nodes. There is no `dangerouslySetInnerHTML`. Tested with `<img src=x onerror=...>` as a search term and `<script>` as a product id.
- **Input limits:** search term is cut to 100 characters. Product id must match a catalogue id exactly as a string. Form fields have `maxLength`.
- **Credentials in URLs:** the sign-in form uses `method="post"` so a password can never end up in the address bar if scripting fails.
- **Images:** loaded with `referrerPolicy="no-referrer"` and lazy loading.
- **Dependencies:** `npm audit --omit=dev` reported 0 vulnerabilities on 2026-12-10.
- **Not set up (Assumed gaps):** no Content-Security-Policy header, no HTTPS or hosting config, no rate limiting. These need a server or host and are not relevant until deployment.

## 7. External integrations
| Service | Purpose | Failure handling |
|---|---|---|
| `cdn.dummyjson.com` | Product photos (`thumbnail.webp`, `1.webp`, and so on). The file list was checked on 2026-12-10: 53 URLs returned HTTP 200. | `Img` replaces a failed image with an inline "Image unavailable" SVG. The browser's default timeout applies. No retry. |
| `dummyjson.com/products` API | Used **once by hand** to copy descriptions, stock, warranty and similar fields into `products.js`. Not called by the app. | Not applicable at runtime |

## 8. Repository notes (Assumed, not confirmed)
- The git repository root is the home folder `/Users/anshityagi`, not this project. Its only commit is unrelated to this project. All project files are untracked. There is no project history to read.
- Cleaned up on 2026-12-10 (TASK-004): the stray root `package.json`, lock files, `node_modules/`, `Frontend/UI_Page`, the empty `src/context/` folder and `.playwright-mcp/` were deleted at the owner's request.
- Port `5173` on this machine belongs to a different project (CareerCrush). This app ran on `5174`.
