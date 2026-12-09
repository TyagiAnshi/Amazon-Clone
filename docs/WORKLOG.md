# Worklog

Newest first. One entry per task.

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
