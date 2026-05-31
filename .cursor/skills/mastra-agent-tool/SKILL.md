---
name: mastra-agent-tool
description: Add or modify a Mastra tool for the BookinAgent booking AI agent in backend/src/ai (createTool with zod schema, businessId-scoped execute). Use when extending agent capabilities, adding tools, or editing tools.js/bookingAgent.js.
---

# Mastra Agent Tool

Add a tool to the booking AI agent. Tools live in `backend/src/ai/tools.js` and are built per-conversation by `createBookingTools(ctx)`. The agent is assembled in `backend/src/ai/bookingAgent.js`.

## Context object

`createBookingTools(ctx)` destructures `{ businessId, conversation, channelUserId }`. Use these — they are trusted server values. NEVER take `businessId` from tool input.

## Tool shape

```js
import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

myTool: createTool({
  id: 'myTool',
  description: 'Short, action-oriented description the LLM reads to decide when to call it',
  inputSchema: z.object({
    someId: z.string().describe('what this is'),
    optional: z.string().optional(),
  }),
  execute: async ({ context }) => {
    // context = validated input. Scope every DB query by businessId from ctx.
    const docs = await SomeModel.find({ businessId, isActive: true }).lean();
    return { /* plain JSON the LLM can use */ };
  },
}),
```

## Steps

1. Add the tool inside the returned object in `createBookingTools` in `ai/tools.js`.
2. Keep `id` unique and matching the key. Write a precise `description` — it drives tool selection.
3. Scope all queries by `businessId` (from `ctx`). For client identity use `findOrCreateClient(businessId, {...})`.
4. To send a channel message from a tool, use `getChannelAdapter(conversation.channel).sendMessage(...)` (see `reserveBooking`).
5. Return small, plain JSON objects.

## Handoff convention

The agent escalates to a human when a tool result has `handoff: true` or the tool is `requestHumanHandoff`. See `processMessageWithAI` in `bookingAgent.js`. If your tool should escalate, return `{ handoff: true, reason }`.

## Fallback mode

When no LLM is configured (`AI_PROVIDER=fallback`), tools are NOT used — `fallbackReply` handles messages with keyword matching. If a capability must work without an LLM, also extend `fallbackReply`.

## Checklist

- [ ] `id` matches key; clear `description`
- [ ] `inputSchema` is a zod object; fields `.describe()`d
- [ ] All DB access scoped by `businessId` from `ctx` (never from input)
- [ ] Returns plain JSON; no secrets leaked
- [ ] Escalation returns `{ handoff: true, reason }` if applicable
