---
name: new-channel-adapter
description: Add a new omnichannel messaging adapter (Telegram/WhatsApp/Instagram/Facebook/Web style) to BookinAgent. Use when adding a new communication channel, integrating a messenger, or extending backend/src/channels.
---

# New Channel Adapter

Add a messaging channel to the omnichannel system in `backend/src/channels/`.

## Conventions

- Every adapter extends `BaseChannelAdapter` (`backend/src/channels/baseAdapter.js`).
- Adapters are registered by lowercase key in `backend/src/channels/index.js` and resolved via `getChannelAdapter(channel)`.
- The channel key must match `Conversation.channel` values used across the app.

## Base contract

```js
export class BaseChannelAdapter {
  constructor(channelName) { this.channelName = channelName; }
  async sendMessage({ channelUserId, businessId, text }) { /* deliver outbound */ }
  normalizeInbound(payload) {
    return { channelUserId, content, clientData };
  }
}
```

## Steps

1. Create `backend/src/channels/<name>Adapter.js`:

```js
import { BaseChannelAdapter } from './baseAdapter.js';

export class <Name>Adapter extends BaseChannelAdapter {
  constructor() { super('<name>'); }

  async sendMessage({ channelUserId, businessId, text }) {
    // call the provider API. Read secrets from env (config/env.js), never hardcode.
    return { sent: true, channel: this.channelName };
  }

  normalizeInbound(payload) {
    return {
      channelUserId: /* provider user id */,
      content: /* message text */ '',
      clientData: { /* name/phone if provided */ },
    };
  }
}
```

2. Register it in `backend/src/channels/index.js` (import + add to the `adapters` map under the lowercase key).

3. If the channel receives inbound webhooks, add a route under `backend/src/routes/channels.js` that:
   - normalizes the payload with `adapter.normalizeInbound(payload)`,
   - routes it through `conversationService` (same flow as `web`/`telegram`).

4. Add any provider credentials to `backend/src/config/env.js` and `.env.example`.

## Checklist

- [ ] Extends `BaseChannelAdapter`, calls `super('<name>')`
- [ ] Registered in `index.js` adapters map
- [ ] `sendMessage` and `normalizeInbound` implemented
- [ ] Secrets via `env`, not hardcoded (user rule: no secrets in frontend/code)
- [ ] Inbound route reuses existing conversation flow
