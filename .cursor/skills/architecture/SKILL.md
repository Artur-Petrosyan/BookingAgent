---
name: architecture
description: Map of the BookinAgent codebase — folder/file layout, what each module does, the request/data flow, and where business logic lives across backend (Node/Express/Mongoose + Mastra AI) and frontend (React/Vite). Use to orient before adding a feature, to locate where a change belongs, or when unsure which file/layer owns a responsibility.
---

# Architecture

BookinAgent is a **multi-tenant AI booking SaaS**: an LLM agent chats with clients across messaging channels and books appointments; business admins manage everything via a React admin UI. Every tenant is a `Business`; all tenant data is scoped by `businessId`.

**Stack:** Node.js + Express 4 + Mongoose 8 + Mastra (AI) on the backend; React 18 + Vite + react-router-dom v7 on the frontend. Plain JavaScript (ESM), no TypeScript.

## Top-level layout

```
BookinAgent/
├── package.json        # root scripts: dev (concurrently), seed, install:all
├── backend/            # API, business logic, AI agent, jobs
└── frontend/           # admin UI + public booking widget
```

- Root `npm run dev` runs backend + frontend together via `concurrently`.
- `backend` and `frontend` are independent npm packages (`--prefix`).

## Backend (`backend/src/`)

```
src/
├── index.js            # bootstrap: Express, CORS, /api, errorHandler, ws hub, cron jobs, DB
├── config/
│   ├── env.js          # ALL config (process.env → env object). Read config only here.
│   └── db.js           # Mongoose connection (real Mongo or in-memory)
├── middleware/
│   ├── auth.js         # JWT: signToken, authenticate, requireRole, requireBusinessAccess
│   ├── tenant.js       # tenantContext = [authenticate, tenantScope] → sets req.businessId
│   └── errorHandler.js # errorHandler, asyncHandler, createError
├── models/             # Mongoose schemas (one per file)
├── routes/             # HTTP layer (thin); mounted in routes/index.js
├── services/           # business logic + DB access (reused by routes/jobs/AI)
├── jobs/               # node-cron background tasks
├── channels/           # omnichannel messaging adapters
├── ai/                 # Mastra booking agent, tools, model provider
├── websocket/hub.js    # admin realtime hub (businessId-scoped sockets)
├── utils/time.js       # time helpers (rangesOverlap, etc.)
└── scripts/            # seed.js, seedData.js, ensureArtur.js (dev/seed)
```

### Layer responsibilities (the core rule)

**`routes/` orchestrate → `services/` do the work → `models/` persist.**
Routes parse/validate input, call a service, shape JSON. No business logic or raw queries with rules in route handlers.

### Models (`models/`) — the domain

| Model | Purpose |
|-------|---------|
| `Business` | Tenant root; everything else references it via `businessId` |
| `User` | Admin users (`super_admin`, `business_admin`); `passwordHash`, `role` |
| `Branch` | Physical locations of a business |
| `Service` | Bookable services (price, `durationMinutes`) |
| `Specialist` | Staff who perform services |
| `Booking` | Core entity; lifecycle `reserved → confirmed/cancelled/expired` |
| `Client` | End customers; `stats` (totalBookings, noShows, cancellations) |
| `Conversation` | Chat threads per client/channel |
| `Faq` | Business Q&A used by the AI agent |
| `Waitlist` | Clients waiting for a freed slot |

All tenant collections start with `businessId` (`ref: 'Business'`, `required`, `index`).

### Routes (`routes/`) — API surface

Mounted in `routes/index.js`:

- Public/auth: `/api/auth`, `/api/businesses`, `/api/channels`, `/api/payments`
- Tenant-scoped (`/api/tenant/*`, all use `tenantContext`): `branches`, `services`, `specialists`, `bookings`, `faq`, `conversations`, `clients`, `waitlist`, `ai`

### Services (`services/`) — business logic

| Service | Owns |
|---------|------|
| `bookingService.js` | Booking lifecycle: create/confirm/expire/cancel/reschedule/attendance + slot-conflict validation |
| `slotService.js` | Real-time availability (`getAvailableSlots`) |
| `clientService.js` | Find-or-create clients, stats |
| `conversationService.js` | Chat thread persistence/retrieval |
| `notificationService.js` | Client-facing message building + dispatch via channel |

### Jobs (`jobs/`) — scheduled work

`index.js` starts them; each is `startXxxJob()`:
- `expireReservations.js` — expire stale `reserved` bookings, notify waitlist
- `sendReminders.js` — pre-appointment reminders
- `noShowCheck.js` — attendance follow-up

### Channels (`channels/`) — omnichannel

`channels/index.js` maps a channel name → adapter instance (`telegram`, `web`, `whatsapp`, `instagram`, `facebook`), all extending `baseAdapter.js`. Inbound messages → AI agent → reply via the same adapter.

### AI (`ai/`) — the agent

- `bookingAgent.js` — Mastra `Agent`; `buildBusinessContext(businessId)` injects FAQ/services/branches into the prompt; classifies and answers, calls tools for actions.
- `tools.js` — `createTool` + `zod` tools (`checkAvailability`, `reserveBooking`, `addToWaitlist`, `requestHumanHandoff`), each `businessId`-scoped.
- `modelProvider.js` — picks LLM by `env.aiProvider` (`ollama` default / `openai` / fallback).

## Frontend (`frontend/src/`)

```
src/
├── main.jsx                # React root
├── App.jsx                 # routes (react-router-dom v7)
├── api/client.js           # ALL HTTP via api() + grouped APIs (authApi, tenantApi, superApi, widgetApi, paymentApi)
├── context/AuthContext.jsx # auth state, JWT in localStorage, useAuth()
├── components/
│   ├── Layout.jsx          # admin shell/nav
│   └── Calendar.jsx        # calendar UI
└── pages/                  # one page per route
    ├── LoginPage, DashboardPage, BookingsPage, CalendarPage,
    ├── ServicesPage, SpecialistsPage, ClientsPage, FaqPage,
    ├── InboxPage, AgentTestPage, SuperAdminPage   # admin
    ├── WidgetPage          # public embeddable booking widget
    └── PayPage             # payment landing (/pay/:ref)
```

- Components never call `fetch` directly — they use a method on a group in `api/client.js`.
- Admin routes are auth-gated via `useAuth()`; `WidgetPage`/`PayPage` are public.

### Frontend structure conventions (target for new code)

New frontend code follows a **folder-per-unit** layout. Each component/page lives in its own folder named after it, with co-located styles. Styling uses **CSS Modules in LESS** (`*.module.less`); `less` is a dev dependency.

```
src/
├── api/
│   └── <name>.js                      # API modules, one file per domain (api/client.js, ...)
├── styles/
│   └── <name>.css                     # GLOBAL styles only (resets, tokens, app-wide)
├── components/                        # GLOBAL reusable components (used by 2+ pages)
│   └── ComponentName/
│       ├── ComponentName.jsx          # (or .js) — the component
│       └── styles.module.less         # only if the component has its own CSS
└── pages/
    └── PageName/
        ├── PageName.jsx               # the page (route target)
        ├── styles.module.less         # page styles (only if needed)
        └── components/                # components used ONLY by this page
            └── ComponentName/
                ├── ComponentName.jsx
                └── styles.module.less # only if that component has CSS
```

**Placement rules:**

- **Global component** (reused across pages) → `components/ComponentName/ComponentName.jsx`.
- **Page** → `pages/PageName/PageName.jsx`.
- **Page-local component** (used by one page only) → `pages/PageName/components/ComponentName/ComponentName.jsx`. Promote it up to global `components/` only once a second page needs it.
- **API** → `src/api/<name>.js`.
- **Global styles** → `src/styles/<name>.css`. **Component/page styles** → co-located `styles.module.less` next to the unit.
- A `styles.module.less` file is created **only when the unit actually has CSS** — don't add empty style files.

**Conventions:**

- Folder and component file share the same PascalCase name (`BookingCard/BookingCard.jsx`).
- Import scoped styles as a module: `import styles from './styles.module.less';` then `className={styles.card}`. Global CSS is imported once (e.g. in `main.jsx`).
- `.jsx` for components with JSX; `.js` only for non-JSX modules.

> Existing files are still flat (`pages/CalendarPage.jsx`, `components/Layout.jsx`). Apply this convention to **new** units; migrate existing ones opportunistically, not in bulk.

## Request & data flow

**Admin action (UI → DB):**
```
Page → api/client.js → POST /api/tenant/... → tenantContext (auth + req.businessId)
     → route handler → service → Mongoose model → Mongo
     → (optional) websocket hub broadcast → admin UI updates live
```

**Client booking (channel → AI → DB):**
```
Channel message → channels/<adapter> → ai/bookingAgent (buildBusinessContext)
     → tool (checkAvailability / reserveBooking) → bookingService → Booking(reserved, 15min TTL)
     → notificationService sends payment link → payment webhook → confirmBookingByPaymentRef → confirmed
     → cron: reminders, no-show, expire+waitlist
```

## Where to make a change (decision guide)

| You want to… | Go to | Related skill |
|--------------|-------|---------------|
| Add an API endpoint | `routes/` (+ mount in `routes/index.js`) | `new-rest-route` |
| Add a collection/entity | `models/` | `new-mongoose-model` |
| Change booking status logic | `services/bookingService.js` | `booking-flow` |
| Change slot availability | `services/slotService.js` | `booking-flow` |
| Add a messaging channel | `channels/` | `new-channel-adapter` |
| Add/modify an AI capability | `ai/tools.js`, `ai/bookingAgent.js` | `mastra-agent-tool` |
| Switch/debug the LLM provider | `ai/modelProvider.js`, `env` | `ai-provider-config` |
| Add a scheduled task | `jobs/` (+ start in `index.js`) | `cron-job` |
| Harden payment confirmation | `routes/payments.js`, `bookingService` | `payment-webhook-security` |
| Build/review frontend | `frontend/src/` | `front-end-expert` |
| Build/review backend | `backend/src/` | `backend-expert` |
| Audit tenant isolation | anywhere touching tenant data | `multitenancy-guard` |
| Security review | backend/frontend | `security-review` |

## Cross-cutting invariants

- **Multi-tenancy:** every tenant query/write is scoped by `businessId`; never trust a client-supplied `businessId`. See `multitenancy-guard`.
- **Config:** only via `config/env.js`; no secrets in code, logs, responses, or the frontend bundle.
- **Errors:** throw `createError(msg, status)`, wrap async handlers in `asyncHandler`; `errorHandler` is the single exit point.
- **AI output is untrusted:** tools re-validate args (`zod`) and re-check availability/ownership in the DB before mutating.
- **Booking transitions are coupled** across `bookingService` + `jobs` + `slotService` — read `booking-flow` before changing them.
