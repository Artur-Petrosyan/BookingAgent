---
name: multitenancy-guard
description: Audit and enforce multi-tenant isolation in BookinAgent so every data access is scoped by businessId and no tenant can access another's data. Use when adding/reviewing routes, services, queries, or investigating cross-tenant access risks.
---

# Multitenancy Guard

BookinAgent is a multi-tenant SaaS. Tenant = `Business`. The cardinal rule: **a request can only ever touch data belonging to its own `businessId`.** A leak here is a security vulnerability (horizontal privilege escalation).

## How tenant context is derived

- `authenticate` (`middleware/auth.js`) sets `req.user` from the JWT.
- `tenantScope` (`middleware/tenant.js`) sets `req.businessId` via `resolveBusinessId`:
  - `business_admin` → forced to `req.user.businessId` (cannot be overridden by client input).
  - `super_admin` → `businessId` taken from params/body/query (intentional cross-tenant access).
- `tenantContext = [authenticate, tenantScope]` — use it on every tenant router.

## Rules

1. Every Mongoose query on tenant data MUST include `businessId: req.businessId`.
2. Lookups by id use `findOne({ _id, businessId })`, NOT `findById(id)` — otherwise a user could read/modify another tenant's document by guessing an id.
3. Creates set `businessId: req.businessId` from server context, never from `req.body.businessId` for a `business_admin`.
4. Updates/deletes filter by both `_id` and `businessId`.
5. Aggregations `$match` on `businessId` as the first stage.
6. In AI tools (`ai/tools.js`) and jobs, `businessId` comes from the trusted `ctx`/booking, never from user free-text.
7. Webhooks (payments) look up by an unguessable provider ref, not by client-supplied `businessId`.

## Audit workflow

1. Grep for risky lookups missing tenant scope:

```bash
rg "findById\(" backend/src
rg "\.find\(\{" backend/src        # verify each includes businessId
rg "findOne\(\{ _id" backend/src   # verify also has businessId
```

2. For each hit, confirm the filter includes `businessId` (or the route is explicitly `super_admin`-only via `requireRole('super_admin')`).
3. Confirm tenant routers call `router.use(tenantContext)`.
4. Confirm no endpoint lets a `business_admin` set `businessId` from input.

## Findings format

- 🔴 **Blocking**: query/update/delete on tenant data without `businessId` scope, or `findById` on tenant docs.
- 🟡 **Suggestion**: missing `requireRole` on admin-only routes; reliance on client `businessId`.
- 🟢 **Nit**: inconsistent scoping style.
