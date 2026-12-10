# CLAUDE.md

Standing rules for every session in this repo. Read this file fully before doing any work.

---

## 1. Project context
- **Project:** Amazon Clone, a learning project: an Amazon.in-style online store (React frontend in `Frontend/` talking to an Express + MongoDB API in `Backend/`)
- **Stack:** React 19, Vite 8, react-router-dom 7, plain CSS, JavaScript, ESLint 10. Node v26 / npm 11 locally. Backend: Node + Express + MongoDB.
- **Key folders:**
  - `Frontend/Amazon-Clone/src/` – application code
  - `Backend/` – all backend code and data (Express + MongoDB API, see DEC-019 and DEC-027; setup in `Backend/README.md`). Nothing backend-related goes in `Frontend/`.
  - `tests/` – tests (none yet; tests sit beside the code in `src/` as `*.test.js(x)`, see DEC-020)
  - `docs/` – documentation (decision log lives here)
- **Run backend (from `Backend/`):** `npm install` · `npm run dev` · `npm test` · lint: not set up yet, install pending (DEC-030). Needs MongoDB and `.env` (see `Backend/.env.example`).
- **Run frontend (from `Frontend/Amazon-Clone/`):** `npm install` · `npm run dev` · test: `npm test` · `npm run lint` · `npm run build`
- **Off-limits without asking:** `.env*`, `infra/`, DB migrations already applied, CI config

---

## 2. How to work
1. Read the task. If anything is unclear, **ask before coding**. Don't guess.
2. Write a short plan (files to touch, approach, risks). **Wait for approval.**
3. Build in small steps. Run tests and lint after each step.
4. Change only what the task needs. No unrelated refactors.
5. At the end, update the documentation (Section 7). **The task is not done until the docs are updated.**

---

## 3. Security
- Never hardcode secrets, keys, tokens or connection strings. Read them from environment variables.
- Never log secrets, passwords, tokens or personal data (PII/PHI).
- Validate and sanitise all external input: request bodies, query params, file uploads, third-party API responses.
- Use parameterised queries / ORM. Never build SQL or shell commands by string concatenation.
- Check auth and authorisation on every protected endpoint. Apply least privilege.
- Never disable SSL, CORS, CSRF, auth or rate limiting to make something work.
- Don't add a new dependency without asking. If approved, say why it was chosen.
- Sensitive data: encrypt at rest where required and keep an audit trail for access.
- Never run destructive commands (`rm -rf`, `DROP`, `git push --force`, `reset --hard`) without explicit approval.

---

## 4. Loop prevention
- **Max 2 attempts** to fix the same error. After that, stop and report:
  what failed, what was tried, the likely root cause, and options.
- Never edit, skip or delete tests just to make them pass.
- Never comment out failing code to get a green build.
- If you're going in circles or the scope keeps growing, stop and ask.
- In code: every loop, retry or poll must have an exit condition, a max attempt count, a timeout, and backoff for network retries.

---

## 5. Code quality
- Follow the existing patterns, naming and folder structure in this repo.
- Small, single-purpose functions. No duplicated logic.
- Strict typing (TypeScript `strict` / Python type hints). No `any` without a reason.
- Add or update tests for every behaviour change.
- Comments explain *why*, not *what*.
- No placeholders, TODOs, mock data or `console.log` left in final code unless approved.
- Tests and lint must pass before you report done.

---

## 6. Error handling
- No empty `catch` blocks. No swallowed exceptions.
- Users get clear messages. Logs get the technical detail. No stack traces or PII in user responses.
- Use one consistent error response shape and correct HTTP status codes.
- Set timeouts on all network, DB and third-party calls. Handle partial failure.
- Handle edge cases explicitly: null/empty, duplicates, invalid formats, concurrency, network failure.
- Fail safe. On an auth or validation error, deny by default.

---

## 7. Documentation (mandatory)

Every task must leave a written record that lets someone understand **what** was done, **how**, and **why** without reading the code.

### 7.1 Files to maintain
| File | Purpose | When to update |
|---|---|---|
| `docs/WORKLOG.md` | One entry per task: what, how, why, with diagrams | End of every task |
| `docs/DECISIONS.md` | One record per decision (ADR style) | Each time a choice between options is made |
| `docs/ARCHITECTURE.md` | Current system overview and diagrams | When structure, data flow or integrations change |
| `README.md` | Setup and run instructions | When setup or commands change |

Create any of these files if missing, using `docs/DOC_TEMPLATES.md`.

### 7.2 What counts as a decision (log every one)
- Choosing a library, pattern, data structure, API shape or DB schema
- Choosing one approach over another (even a small one)
- Any trade-off: performance vs simplicity, security vs convenience
- Any assumption made because information was missing
- Anything deliberately **not** done, and why
- Any deviation from these rules (with the reason and who approved it)

### 7.3 Rules for writing docs
- Plain language. Short sentences. No filler.
- Every entry answers: **What? How? Why? Alternatives considered? Impact/risks?**
- Name exact files, functions, endpoints and tables touched.
- Include at least one **Mermaid diagram** per WORKLOG entry (flowchart, sequence, ER, or state, whichever fits best).
- Diagrams must match the code as built, not the plan.
- Append new entries at the top (newest first). Never delete old entries. Mark them `Superseded by DEC-XXX` instead.
- Dates in `YYYY-MM-DD`.

### 7.4 End-of-task summary (in chat)
Finish every task with:
1. Files changed (with a one-line reason each)
2. Decisions made (IDs from `DECISIONS.md`)
3. Tests added or run, and results
4. Risks, assumptions, and anything left undone
