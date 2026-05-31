---
name: new-rest-route
description: Add a tenant-scoped Express REST route to BookinAgent using tenantContext, asyncHandler/createError, and businessId filtering. Use when adding API endpoints under backend/src/routes.
---

# New REST Route

Add an Express router in `backend/src/routes/` following project conventions.

## Conventions

- ESM, `import { Router } from 'express'`; `export default router`.
- Tenant-scoped routers call `router.use(tenantContext)` (`middleware/tenant.js`). This runs `authenticate` then sets `req.businessId` via `resolveBusinessId`.
- Wrap every async handler in `asyncHandler` and throw via `createError(message, status)` (`middleware/errorHandler.js`).
- ALWAYS filter and write with `businessId: req.businessId`. Never trust client-supplied `businessId` on tenant data.
- Mount the router in `backend/src/routes/index.js`.

## Template

```js
import { Router } from 'express';
import { X } from '../models/X.js';
import { tenantContext } from '../middleware/tenant.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';

const router = Router({ mergeParams: true });
router.use(tenantContext);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const items = await X.find({ businessId: req.businessId });
    res.json({ items });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    if (!req.body.name) throw createError('name required');
    const item = await X.create({ ...req.body, businessId: req.businessId });
    res.status(201).json({ item });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const item = await X.findOne({ _id: req.params.id, businessId: req.businessId });
    if (!item) throw createError('Not found', 404);
    res.json({ item });
  })
);

export default router;
```

## Role-restricted endpoints

For super-admin-only or business-scoped checks use `requireRole(...)` / `requireBusinessAccess` from `middleware/auth.js`.

## Checklist

- [ ] `router.use(tenantContext)` for tenant data
- [ ] Every query/update/delete scoped by `businessId: req.businessId`
- [ ] Lookups by id use `findOne({ _id, businessId })`, not `findById`
- [ ] Handlers wrapped in `asyncHandler`; errors via `createError`
- [ ] Input validated server-side; 404 on missing resource
- [ ] Mounted in `routes/index.js`
