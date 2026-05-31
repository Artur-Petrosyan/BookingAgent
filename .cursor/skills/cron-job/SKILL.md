---
name: cron-job
description: Add a node-cron background job to BookinAgent following the start*Job() pattern used by expireReservations/sendReminders/noShowCheck. Use when adding scheduled tasks, reminders, or periodic cleanups under backend/src/jobs.
---

# Cron Job

Background jobs use `node-cron` and live in `backend/src/jobs/`. Each file exports a `start<Name>Job()` function registered at startup.

## Pattern

```js
import cron from 'node-cron';
import { Booking } from '../models/Booking.js';

export function startMyJob() {
  cron.schedule('* * * * *', async () => {
    try {
      const docs = await Booking.find({ /* scoped filter */ }).limit(50);
      for (const doc of docs) {
        // do work; log progress with a [cron] prefix
        console.log('[cron] processed', doc._id);
      }
    } catch (err) {
      console.error('[cron] myJob failed', err.message);
    }
  });
}
```

## Steps

1. Create `backend/src/jobs/<name>.js` exporting `start<Name>Job()`.
2. Register it where existing jobs are started (search for `startExpireReservationsJob` to find the startup wiring in `backend/src/index.js`).
3. Always `.limit(...)` batch queries so a backlog can't blow up a single tick.
4. Use status + indexed-field filters (the `Booking` model has `{ status, expiresAt }` indexes) for efficient queries.
5. Wrap the body in try/catch — an unhandled throw inside a cron tick is easy to miss.
6. Cross-tenant jobs iterate all businesses; keep each DB operation scoped by the document's own `businessId`.

## Conventions

- Log with `[cron]` prefix.
- Idempotent work: jobs may run repeatedly; guard with timestamp fields (e.g. `reminderSentAt`, `noShowAskedAt`) so the same record isn't processed twice.
- To message clients, resolve the channel via `getChannelAdapter(conversation.channel)` and the latest `Conversation` (see `expireReservations.js` `tryNotifyWaitlist`).

## Checklist

- [ ] Exports `start<Name>Job()`, registered at startup
- [ ] Batched with `.limit()`
- [ ] try/catch with `[cron]` error log
- [ ] Idempotent (guard timestamp field)
- [ ] Tenant scoping preserved per document
