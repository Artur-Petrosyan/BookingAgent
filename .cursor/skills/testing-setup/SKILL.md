---
name: testing-setup
description: Set up and write backend tests for BookinAgent using node:test (Node 20+) and the already-installed mongodb-memory-server for an in-memory MongoDB. Use when adding tests, configuring a test runner, or writing tests for services/routes/jobs.
---

# Testing Setup

The backend currently has no tests but already ships `mongodb-memory-server` as a devDependency and targets Node 20+. Use the built-in `node:test` runner — no extra dependencies, ESM-native.

## Add the script

In `backend/package.json` scripts:

```json
"test": "node --test"
```

Run from `backend/`: `npm test` (discovers `*.test.js`).

## In-memory MongoDB harness

Spin up a fresh DB per run so tests are isolated and deterministic. Create `backend/test/helpers/db.js`:

```js
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod;

export async function connect() {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}

export async function clear() {
  for (const c of Object.values(mongoose.connection.collections)) {
    await c.deleteMany({});
  }
}

export async function close() {
  await mongoose.disconnect();
  await mongod.stop();
}
```

## Test pattern

```js
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { connect, clear, close } from './helpers/db.js';
import { createReservation } from '../src/services/bookingService.js';

before(connect);
after(close);
beforeEach(clear);

test('createReservation sets reserved status and 15min TTL', async () => {
  const booking = await createReservation({ /* businessId, branchId, clientId, services */ });
  assert.equal(booking.status, 'reserved');
  assert.ok(booking.expiresAt > new Date());
});
```

## What to test first (highest value)

1. **Tenant isolation** — a query scoped by `businessId` never returns another tenant's docs (see `multitenancy-guard` skill).
2. **Booking lifecycle** — `createReservation` → expire → confirm (see `booking-flow` skill). Assert status/`expiresAt`/`paymentStatus` transitions.
3. **Payment webhook** — secret rejection + idempotent confirm (see `payment-webhook-security` skill).
4. **Slot service** — `reserved`/`confirmed` bookings block overlapping slots.
5. **Routes** — mount the Express app, hit endpoints with a valid JWT, assert `businessId` scoping and 401/403/404 paths.

## Conventions

- One in-memory server per test file; `clear()` in `beforeEach` for isolation.
- Tests assert real behavior and fail when logic breaks — avoid asserting only "it ran".
- Keep tests deterministic: control time where TTL/cron matters (inject/override `now` or assert ranges).
- Don't hit external providers (Ollama/OpenAI/payment) — use `AI_PROVIDER=fallback` or stub.
