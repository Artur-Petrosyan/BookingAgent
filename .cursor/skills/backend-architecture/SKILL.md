---
name: backend-architecture
description: Map of the BookinAgent backend (Node.js + Express 4 + Mongoose 8 + Mastra AI) — folder/file layout, layer responsibilities, models, routes, services, jobs, channels, the AI agent, and backend invariants. Use to orient in `backend/src`, to locate where a backend change belongs, or when unsure which file/layer owns a backend responsibility.
---

# Backend Architecture

BookinAgent is a **multi-tenant AI booking SaaS**: an LLM agent chats with clients across messaging channels and books appointments. Every tenant is a `Business`; all tenant data is scoped by `businessId`.

**Backend stack:** Node.js + Express 4 + Mongoose 8 + Mastra (AI). Plain JavaScript (ESM), no TypeScript.

> For the frontend, see the `front-end-architecture` skill.

## Layout (`backend/src/`)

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

## Layer responsibilities (the core rule)

**`routes/` orchestrate → `services/` do the work → `models/` persist.**
Routes parse/validate input, call a service, shape JSON. No business logic or raw queries with rules in route handlers.

## Models (`models/`) — the domain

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

## Routes (`routes/`) — API surface

Mounted in `routes/index.js`:

- Public/auth: `/api/auth`, `/api/businesses`, `/api/channels`, `/api/payments`
- Tenant-scoped (`/api/tenant/*`, all use `tenantContext`): `branches`, `services`, `specialists`, `bookings`, `faq`, `conversations`, `clients`, `waitlist`, `ai`

## Services (`services/`) — business logic

| Service | Owns |
|---------|------|
| `bookingService.js` | Booking lifecycle: create/confirm/expire/cancel/reschedule/attendance + slot-conflict validation |
| `slotService.js` | Real-time availability (`getAvailableSlots`) |
| `clientService.js` | Find-or-create clients, stats |
| `conversationService.js` | Chat thread persistence/retrieval |
| `notificationService.js` | Client-facing message building + dispatch via channel |

## Jobs (`jobs/`) — scheduled work

`index.js` starts them; each is `startXxxJob()`:
- `expireReservations.js` — expire stale `reserved` bookings, notify waitlist
- `sendReminders.js` — pre-appointment reminders
- `noShowCheck.js` — attendance follow-up

## Channels (`channels/`) — omnichannel

`channels/index.js` maps a channel name → adapter instance (`telegram`, `web`, `whatsapp`, `instagram`, `facebook`), all extending `baseAdapter.js`. Inbound messages → AI agent → reply via the same adapter.

## AI (`ai/`) — the agent

- `bookingAgent.js` — Mastra `Agent`; `buildBusinessContext(businessId)` injects FAQ/services/branches into the prompt; classifies and answers, calls tools for actions.
- `tools.js` — `createTool` + `zod` tools (`checkAvailability`, `reserveBooking`, `addToWaitlist`, `requestHumanHandoff`), each `businessId`-scoped.
- `modelProvider.js` — picks LLM by `env.aiProvider` (`ollama` default / `openai` / fallback).

## Where to make a backend change (decision guide)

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
| Build/review backend | `backend/src/` | `backend-expert` |
| Audit tenant isolation | anywhere touching tenant data | `multitenancy-guard` |
| Security review | backend | `security-review` |

## Backend invariants

- **Multi-tenancy:** every tenant query/write is scoped by `businessId`; never trust a client-supplied `businessId`. See `multitenancy-guard`.
- **Config:** only via `config/env.js`; no secrets in code, logs, or responses.
- **Errors:** throw `createError(msg, status)`, wrap async handlers in `asyncHandler`; `errorHandler` is the single exit point.
- **AI output is untrusted:** tools re-validate args (`zod`) and re-check availability/ownership in the DB before mutating.
- **Booking transitions are coupled** across `bookingService` + `jobs` + `slotService` — read `booking-flow` before changing them.
