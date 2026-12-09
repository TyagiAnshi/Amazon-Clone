# DOC_TEMPLATES.md

Templates Claude uses for `docs/WORKLOG.md`, `docs/DECISIONS.md` and `docs/ARCHITECTURE.md`.
Copy the template block, fill it in, and put it at the top of the target file (newest first).

---

## A. WORKLOG entry  →  `docs/WORKLOG.md`

```markdown
## [YYYY-MM-DD] TASK-### — <short task title>

### Summary
One or two sentences: what was built or changed and the result.

### What was done
- <change 1>
- <change 2>

### How it was done
1. <step 1: file/function touched and what changed>
2. <step 2>
3. <step 3>

**Files changed**
| File | Change | Reason |
|---|---|---|
| `src/...` | Added / Modified / Deleted | <why> |

### Why it was done this way
- <reason 1, linked to the requirement or constraint>
- Decisions: DEC-###, DEC-###

### Diagram
<!-- Pick the type that best explains the change -->
```mermaid
flowchart TD
    A[User submits form] --> B{Input valid?}
    B -- No --> C[Return 400 with field errors]
    B -- Yes --> D[Service: createRecord]
    D --> E[(Database)]
    D --> F[Write audit log]
    E --> G[Return 201 Created]
```

### Error handling & edge cases
| Case | Handling |
|---|---|
| Empty / invalid input | 400 + field-level message |
| DB timeout | Retry ×2 with backoff, then 503 |
| Unauthorised | 401 / 403, no details leaked |

### Security notes
- <input validation, auth checks, secrets, PII handling>

### Tests
- Added: <test names / files>
- Result: <pass/fail, coverage if known>

### Assumptions / open items / not done
- <assumption made and why>
- <what is left and why>
```

---

## B. Decision record  →  `docs/DECISIONS.md`

```markdown
## DEC-### — <decision title>
- **Date:** YYYY-MM-DD
- **Status:** Accepted | Proposed | Superseded by DEC-###
- **Related task:** TASK-###

### Context
What problem or constraint forced a choice.

### Options considered
| Option | Pros | Cons |
|---|---|---|
| A. <option> | ... | ... |
| B. <option> | ... | ... |
| C. <option> | ... | ... |

### Decision
Chose **<option>**.

### Why
- <main reason>
- <secondary reason>

### Consequences
- Positive: ...
- Negative / trade-offs: ...
- Follow-up needed: ...

### Diagram (optional)
```mermaid
flowchart LR
    Problem --> OptionA[Option A]
    Problem --> OptionB[Option B ✔]
    OptionB --> Outcome[Outcome / impact]
```
```

---

## C. Architecture overview  →  `docs/ARCHITECTURE.md`

```markdown
# Architecture
_Last updated: YYYY-MM-DD (TASK-###)_

## 1. System overview
Plain-language description of what the system does and its main parts.

```mermaid
flowchart LR
    U[User / Browser] --> FE[Frontend]
    FE --> API[Backend API]
    API --> DB[(Database)]
    API --> EXT[Third-party services]
    API --> Q[Queue / Jobs]
```

## 2. Components
| Component | Responsibility | Location |
|---|---|---|
| Frontend | ... | `src/app/` |
| API | ... | `src/api/` |

## 3. Key flows
```mermaid
sequenceDiagram
    actor User
    participant FE as Frontend
    participant API
    participant DB
    User->>FE: Action
    FE->>API: POST /resource
    API->>API: Validate + auth check
    API->>DB: Insert
    DB-->>API: OK
    API-->>FE: 201 Created
    FE-->>User: Success message
```

## 4. Data model
```mermaid
erDiagram
    USER ||--o{ ORDER : places
    ORDER ||--|{ ORDER_ITEM : contains
    USER {
        uuid id PK
        string email
    }
    ORDER {
        uuid id PK
        uuid user_id FK
        string status
    }
```

## 5. State changes (if any)
```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Submitted
    Submitted --> Approved
    Submitted --> Rejected
    Approved --> [*]
```

## 6. Security model
- Auth method, roles, data protection, secrets handling.

## 7. External integrations
| Service | Purpose | Failure handling |
|---|---|---|
```
