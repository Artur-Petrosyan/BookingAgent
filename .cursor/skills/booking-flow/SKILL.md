---
name: booking-flow
description: Reference for the BookinAgent booking lifecycle (reserved -> 15min TTL -> payment link -> webhook -> confirmed -> reminder/no-show) and the services/jobs that drive it. Use when modifying slotService, bookingService, jobs, or anything touching booking status transitions.
---

# Booking Flow

End-to-end lifecycle of a `Booking` (`backend/src/models/Booking.js`). Understand this before changing status transitions, slots, or jobs — they are coupled.

## States

`status`: `reserved` → `confirmed` | `cancelled` | `expired`
`paymentStatus`: `pending` → `paid`

## Happy path

1. **Intent**: AI agent classifies (FAQ → booking → handoff) in `ai/bookingAgent.js`.
2. **Find slots**: `getAvailableSlots(...)` in `services/slotService.js` (no breaks system; real-time only).
3. **Reserve**: `createReservation(...)` in `services/bookingService.js` → `status: reserved`, sets `expiresAt = now + 15 min`, builds `paymentLink`. Triggered by AI tool `reserveBooking` or admin `POST /api/tenant/bookings`.
4. **Payment link** delivered to the client via the channel adapter / `notificationService.buildPaymentLinkMessage`.
5. **Confirm**: payment provider calls `POST /api/payments/webhook` (header `X-Webhook-Secret`) → `confirmBookingByPaymentRef(paymentRef)` → `status: confirmed`, `paymentStatus: paid`, `confirmedAt`. Dev: `POST /api/payments/simulate/:paymentRef`. Manual: `POST /api/tenant/bookings/:id/confirm-manual`.
6. **Reminder**: cron sends reminder ~1h before (`jobs/sendReminders.js`, sets `reminderSentAt`).
7. **No-show**: `jobs/noShowCheck.js` asks/marks `attended` (`noShowAskedAt`, `attended`).

## Background jobs (`backend/src/jobs/`)

- `expireReservations.js` — every minute: finds `reserved` with `expiresAt <= now`, calls `expireBooking`, then `tryNotifyWaitlist` to offer the freed slot to `Waitlist` entries.
- `sendReminders.js` — pre-appointment reminders.
- `noShowCheck.js` — attendance follow-up.

## Invariants to preserve

- A `reserved` booking holds the slot ONLY until `expiresAt`; slot search must treat `reserved` (unexpired) and `confirmed` as occupied.
- Confirmation must be idempotent (webhook may retry) — see `payment-webhook-security` skill.
- On expire/cancel, free the slot AND notify the waitlist.
- All transitions keep `businessId` scoping intact.

## Where to change what

| Change | File |
|--------|------|
| Slot availability logic | `services/slotService.js` |
| Create/cancel/reschedule/expire/confirm | `services/bookingService.js` |
| New status or field | `models/Booking.js` (+ migration of consumers) |
| Timing of expiry/reminders | `jobs/*` (see `cron-job` skill) |
| Client-facing messages | `services/notificationService.js` |
