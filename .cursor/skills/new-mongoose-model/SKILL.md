---
name: new-mongoose-model
description: Create a new Mongoose model for BookinAgent following multi-tenant conventions (businessId scoping, indexes, refs, timestamps). Use when adding an entity/collection under backend/src/models.
---

# New Mongoose Model

Add a Mongoose schema in `backend/src/models/` consistent with existing models (`Booking.js`, `Service.js`, etc.).

## Conventions

- ESM only (`type: module`), `import mongoose from 'mongoose'`.
- Every tenant-owned entity MUST have `businessId` (ref `Business`, `required: true, index: true`).
- Use `{ timestamps: true }`.
- Use `enum` for status-like string fields with a `default`.
- Add compound indexes for common query patterns (e.g. `{ businessId: 1, status: 1 }`).
- Export as a named export: `export const X = mongoose.model('X', schema)`.

## Template

```js
import mongoose from 'mongoose';

const xSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['active', 'archived'],
      default: 'active',
      index: true,
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

xSchema.index({ businessId: 1, status: 1 });

export const X = mongoose.model('X', xSchema);
```

## Checklist

- [ ] `businessId` present, required, indexed (unless it's a global/super-admin entity)
- [ ] `{ timestamps: true }`
- [ ] Enums have defaults; refs use exact model names
- [ ] Compound index matches real query filters used in routes/services
- [ ] Named export, ESM imports
- [ ] If queried with `isActive`, field exists with sensible default

## Related

- Wire it into a route: see the `new-rest-route` skill.
- Tenant isolation rules: see the `multitenancy-guard` skill.
