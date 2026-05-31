---
name: backend-expert
description: Expert Node.js (ESM) + Express + Mongoose backend guidance and best practices for the BookinAgent API, services, jobs, WebSocket hub, and Mastra AI agent. Covers routing, multi-tenant businessId isolation, error handling, validation, security, and performance. Use when building or reviewing anything under backend/src.
---

# Back-End Expert

Best practices for the BookinAgent backend: **Node.js + Express 4 + Mongoose 8, plain JavaScript (ESM, `.js`)**. No TypeScript (per project spec). Match existing patterns in `backend/src` (`routes/`, `services/`, `models/`, `middleware/`, `jobs/`, `channels/`, `ai/`).

## Architecture (how the layers fit)

- `index.js` — app bootstrap: Express, CORS (`env.frontendUrl`), `express.json()`, `/api` routes, `errorHandler` last, `ws` WebSocket server on `/ws`, cron jobs, DB connect.
- `routes/` — thin HTTP layer. Parse/validate input, call services, shape the JSON response. No business logic.
- `services/` — business logic and DB access (`bookingService`, `slotService`, `clientService`, `conversationService`, `notificationService`). Reusable from routes, jobs, channels, and AI tools.
- `models/` — Mongoose schemas. All tenant data carries `businessId`.
- `middleware/` — `auth.js` (JWT), `tenant.js` (tenant scoping), `errorHandler.js`.
- `jobs/` — node-cron background tasks (`expireReservations`, `sendReminders`, `noShowCheck`).
- `channels/` — omnichannel adapters; `ai/` — Mastra booking agent + tools.

**Rule:** routes orchestrate, services do the work. Don't put queries or business rules directly in route handlers (the booking flow lives in `bookingService`, not `routes/bookings.js`).

## Project conventions (follow these first)

- ESM everywhere: `import`/`export`, `"type": "module"`. Always include the `.js` extension in relative imports (`'../models/Booking.js'`).
- Read config only via `env` (`config/env.js`). Never read `process.env` directly elsewhere; add new keys to `env` with a sane default.
- Every async route handler is wrapped in `asyncHandler`; throw domain errors with `createError(message, status, details)` (`middleware/errorHandler.js`). Never `try/catch` just to `res.status(500)` — let `errorHandler` handle it.
- Tenant-scoped routers call `router.use(tenantContext)` and ALWAYS filter/write with `businessId: req.businessId`.
- Responses are JSON objects with a named key (`{ bookings }`, `{ booking }`, `{ error }`), not bare arrays.
- Mount every new router in `routes/index.js`; tenant routers live under `/tenant/*`.

## Routing pattern

Thin handlers: validate, delegate, respond. Match `routes/bookings.js`.

```js
import { Router } from 'express';
import { Booking } from '../models/Booking.js';
import { tenantContext } from '../middleware/tenant.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';

const router = Router({ mergeParams: true });
router.use(tenantContext);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const bookings = await Booking.find({ businessId: req.businessId });
    res.json({ bookings });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    if (!req.body.name) throw createError('name required');
    const created = await Booking.create({ ...req.body, businessId: req.businessId });
    res.status(201).json({ booking: created });
  })
);

export default router;
```

- Use correct status codes: `201` on create, `200` on read/update, `4xx` via `createError`. Conflicts (slot taken) are `409`; gone (expired) `410`; not found `404`.
- Don't trust client-supplied `businessId` on tenant data — always use `req.businessId` from `tenantContext`.

## Multi-tenant isolation (most important rule)

`tenant.js` derives `req.businessId` (`business_admin` → own; `super_admin` → from params/body/query). Every tenant query MUST be scoped:

```js
// read
await Booking.find({ businessId: req.businessId });
// fetch one — scope by BOTH id and businessId
await Booking.findOne({ _id: req.params.id, businessId: req.businessId });
// update — scope in the filter, never findById then save without a tenant check
await Booking.updateOne({ _id: id, businessId: req.businessId }, update);
```

- **Never `findById(id)` for tenant data in a route** — it lets one tenant touch another's records. Use `findOne({ _id, businessId })`. Service helpers that mutate a booking (`cancelBooking`, `rescheduleBooking`, `markAttendance`) take `businessId` as an argument and scope by it; always pass `req.businessId` through.
- Services invoked by jobs/AI receive `businessId` explicitly as an argument; keep that signature.
- `requireRole(...roles)` / `requireBusinessAccess` (`middleware/auth.js`) gate sensitive or `super_admin`-only actions.

## Services layer

- Pure-ish functions that take primitives/ids and return documents or plain results; throw `createError` on invalid state.
- Keep transitions centralized: booking lifecycle (`reserved → confirmed/expired/cancelled`) lives in `bookingService`. Don't duplicate status logic in routes or jobs — call the service.
- Update related aggregates atomically with `$inc`/`$set` (`Client.updateOne({ _id }, { $inc: { 'stats.totalBookings': 1 } })`), not read-modify-write.
- Use `.lean()` for read-only queries that don't need Mongoose documents (faster, less memory).
- Guard against race conditions on shared resources: `validateSlotAvailability` before creating a reservation; re-check on reschedule.

## Models (Mongoose)

- One schema per file in `models/`, `export const X = mongoose.model('X', schema)`.
- Tenant collections start with `businessId` (`ref: 'Business'`, `required: true`, `index: true`).
- Use `enum` for status fields; set sensible `default`s; `{ timestamps: true }` for `createdAt`/`updatedAt`.
- Add compound indexes for real query/sort patterns (`{ businessId: 1, 'services.startAt': 1 }`, `{ status: 1, expiresAt: 1 }`). Index fields used in filters and sorts.
- Reference related docs by `ObjectId` + `ref`; `populate` only the fields you need (`.populate('clientId', 'name phone')`).
- Subdocuments that are never queried by `_id` use `{ _id: false }`.

## Validation

- Validate required inputs at the route boundary with explicit `createError` checks (cheap, clear messages). The frontend re-validates for UX, but the server is the source of truth.
- For AI tool inputs, use `zod` schemas (already a dependency, used in `ai/tools.js`) so the LLM gets structured, validated args.
- Coerce and bound query params (`new Date(req.query.from)`, split CSV ids) before use; reject obviously bad input early.
- Never pass raw `req.body` into `Mongoose.create`/`update` without controlling which fields are allowed (avoid mass-assignment of `businessId`, `role`, `status`).

## Error handling

- Single `errorHandler` at the end of the chain logs and returns `{ error, details? }` with `err.status || 500`.
- Throw via `createError(message, status, details)`; let `asyncHandler` forward rejections. Don't swallow errors or return ad-hoc shapes.
- Don't leak internals (stack traces, driver errors) to clients — `errorHandler` already maps to a clean message.

## Background jobs (node-cron)

- Each job is a `startXxxJob()` exported from `jobs/`, scheduled in `index.js`. Follow `expireReservations`/`sendReminders`/`noShowCheck`.
- Jobs must be idempotent and self-scoped: query the precise set (`status: 'reserved', expiresAt: { $lte: now }`) and guard against double-processing (set a marker like `reminderSentAt`).
- Wrap job bodies in try/catch and log; a thrown error must not crash the process or stop the schedule.
- Keep cron cadence sensible; avoid overlapping long runs (use a guard flag if a tick can exceed the interval).

## WebSocket (admin hub)

- The `ws` server authenticates via `?token=` JWT in `index.js`, then `registerSocket(businessId, ws)` (`websocket/hub.js`). Messages are tenant-scoped by `businessId`.
- Broadcast through the hub from services (e.g. on booking confirmation), not by reaching into sockets from routes.
- Validate/parse any inbound socket message as untrusted input; clean up registrations on close.

## AI / Mastra integration

- The booking agent (`ai/bookingAgent.js`) uses tools (`ai/tools.js`) created with `createTool` + `zod` schemas; every tool `execute` is `businessId`-scoped.
- Provider is chosen in `ai/modelProvider.js` via `env.aiProvider` (`ollama` default, `openai`, fallback). Don't hardcode models/keys — go through `env`.
- Treat LLM output as untrusted: tools must validate args and re-check availability/ownership in the DB before mutating (never let the model bypass `validateSlotAvailability` or tenant scoping).

## Security (backend)

- **No secrets in code**: `jwtSecret`, `paymentWebhookSecret`, `openaiApiKey` come from `env`/`.env` only. Never log them or return them in responses.
- Auth: `authenticate` verifies JWT and loads the user with `.select('-passwordHash')`. Hash passwords with `bcryptjs`; never store or return `passwordHash`.
- Payment webhooks: verify the `X-Webhook-Secret` against `env.paymentWebhookSecret`, make confirmation idempotent, and key off `paymentProviderRef`. (See the `payment-webhook-security` skill.)
- Avoid NoSQL injection: don't spread unvalidated `req.query`/`req.body` into query objects where an attacker could inject operators (`$gt`, `$ne`). Whitelist fields.
- Set/confirm `cors` origin to `env.frontendUrl`; don't use `*` with credentials.
- Use parameterized Mongoose queries (objects), never string-built queries.

## Performance

- Add indexes for every hot query/sort; verify with the actual filter shape used in routes.
- Use `.lean()`, `.select()` projections, and pagination/limits for list endpoints (bookings, clients, conversations) — don't return unbounded collections.
- Batch related writes; prefer atomic operators (`$inc`, `$set`, `$push`) over fetch-mutate-save loops.
- Avoid N+1: `populate` or a single `$in` query instead of querying inside a loop.
- Keep request handlers non-blocking; offload periodic/heavy work to cron jobs.

## Code quality & maintainability

- No dead code, leftover `console.log` (use the existing `[tag]` logging style sparingly), or commented-out blocks.
- Name by intent (`expiresAt`, `paymentProviderRef`), not by type. Hoist repeated literals (statuses, roles) into shared constants.
- Keep routes thin and services focused; split a service once it mixes unrelated concerns.
- Reuse `utils/` (e.g. `time.js` `rangesOverlap`) instead of re-implementing.
- Run the server (`npm run dev`) and exercise the endpoint before finishing; seed data via `npm run seed` when needed.

## Testing (node:test + mongodb-memory-server)

- Use the built-in `node:test` runner and the already-installed `mongodb-memory-server` for an in-memory Mongo (see the `testing-setup` skill).
- Test the service layer directly (booking lifecycle, slot conflicts) and route behavior (auth required, tenant isolation, status codes).
- Cover states that matter: happy path, validation failure, conflict (`409`), expired (`410`), and cross-tenant access denial.

## Review checklist

- [ ] Route handlers are thin; business logic lives in `services/`
- [ ] Every async handler wrapped in `asyncHandler`; errors via `createError`
- [ ] All tenant queries/writes scoped by `businessId` (`findOne({ _id, businessId })`, not bare `findById`)
- [ ] No client-supplied `businessId` trusted on tenant data
- [ ] Required inputs validated at the boundary; AI tool args via `zod`
- [ ] Correct status codes (`201`/`200`/`404`/`409`/`410`)
- [ ] Responses are named JSON objects, not bare arrays
- [ ] New models scope `businessId` + needed indexes + `enum`/defaults + `timestamps`
- [ ] `.lean()`/projections/pagination on list reads; no N+1
- [ ] Atomic updates (`$inc`/`$set`) instead of read-modify-write
- [ ] Config via `env` only; no secrets in code/logs/responses
- [ ] Webhooks verify secret + idempotent
- [ ] Jobs idempotent, self-scoped, try/catch wrapped
- [ ] WebSocket messages tenant-scoped and validated; registrations cleaned up
- [ ] New router mounted in `routes/index.js`; ESM imports include `.js`
- [ ] No dead code / stray `console.log`; intent-revealing names
