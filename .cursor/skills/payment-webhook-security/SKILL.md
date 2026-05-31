---
name: payment-webhook-security
description: Review and harden the BookinAgent payment webhook (X-Webhook-Secret verification, idempotent confirmation, no race conditions) in routes/payments.js and bookingService. Use when changing payment confirmation, webhooks, or reviewing payment security.
---

# Payment Webhook Security

The payment webhook is the only thing that flips a booking to `confirmed`/`paid`. It is unauthenticated by JWT and reachable by an external provider, so it must be defended carefully. Code: `backend/src/routes/payments.js` + `confirmBookingByPaymentRef` in `services/bookingService.js`.

## Current contract

- `POST /api/payments/webhook` verifies `req.headers['x-webhook-secret']` (or `?secret=`) against `env.paymentWebhookSecret`; mismatch → `createError('Invalid webhook secret', 401)`.
- Confirms only on `event` `payment.completed` / `checkout.session.completed`, looked up by `paymentRef` (unguessable provider ref) — never by client `businessId`.
- `POST /api/payments/simulate/:paymentRef` is blocked when `NODE_ENV=production`.
- `GET /api/payments/status/:paymentRef` exposes limited fields only.

## Security checklist

- [ ] **Secret compared correctly**: ideally constant-time compare; reject empty/undefined secret (don't let `undefined === undefined` pass — confirm `env.paymentWebhookSecret` is always set).
- [ ] **Secret from env only**: never hardcoded, never sent to frontend (user rule).
- [ ] **Idempotency**: a retried webhook for an already-`confirmed` booking must NOT double-charge, double-notify, or error. `confirmBookingByPaymentRef` should no-op (or return existing) if already `confirmed`/`paid`.
- [ ] **No race conditions**: concurrent webhook + manual confirm shouldn't both run side effects. Prefer an atomic conditional update (e.g. `findOneAndUpdate({ paymentRef, status: 'reserved' }, { status: 'confirmed', ... })`) and act only if a doc was actually transitioned.
- [ ] **Lookup by unguessable ref**: confirm by `paymentProviderRef`, not by ids a client controls.
- [ ] **Reject unknown/missing `paymentRef`** with a clear error (already done).
- [ ] **Don't leak data** in `status` endpoint (already limited via `.select`).
- [ ] **Simulate disabled in prod** (already gated) — confirm `NODE_ENV` is set in production.
- [ ] **Signature verification** (when a real provider is added): verify the provider's HMAC signature over the raw body, not just a shared header secret.

## Findings format

- 🔴 **Blocking**: missing/weak secret check, non-idempotent confirm enabling double-charge, race that runs side effects twice, confirm-by-client-id.
- 🟡 **Suggestion**: non-constant-time compare, missing raw-body signature verification.
- 🟢 **Nit**: logging/observability gaps.
