---
name: ai-provider-config
description: Configure and troubleshoot the BookinAgent LLM provider (Ollama local, OpenAI, or fallback) via modelProvider.js and env. Use when switching AI providers, changing models, or debugging "agent not responding"/Ollama connection issues.
---

# AI Provider Config

The agent's model is resolved by `getChatModel()` in `backend/src/ai/modelProvider.js`, driven by `env.aiProvider` (`backend/src/config/env.js`).

## Three modes

| `AI_PROVIDER` | Behavior | Required env |
|---------------|----------|--------------|
| `ollama` (default) | Local LLM via OpenAI-compatible API | `OLLAMA_MODEL`, `OLLAMA_BASE_URL` (e.g. `http://127.0.0.1:11434/v1`) |
| `openai` | Hosted OpenAI | `OPENAI_API_KEY` (not `sk-your-key`), `OPENAI_MODEL` |
| `fallback` | No LLM — keyword FAQ replies only | none |

`getChatModel()` returns `null` for `fallback`, for `openai` with a missing/placeholder key, or for unknown providers. When it returns `null`, `processMessageWithAI` uses `fallbackReply` (no tools).

## Switching providers

Edit `backend/.env`:

```env
AI_PROVIDER=ollama
OLLAMA_MODEL=llama3.2
OLLAMA_BASE_URL=http://127.0.0.1:11434/v1
```

For OpenAI:

```env
AI_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
```

Restart backend. Confirm log line via `getAiProviderLabel()`: `[ai] Provider: ollama/llama3.2 @ ...`.

## Troubleshooting Ollama

`checkOllamaConnection()` pings `{base}/api/tags` (strips `/v1`). If the agent silently falls back:

1. Is Ollama running? `ollama serve`
2. Is the model pulled and tool-capable? `ollama list` (use e.g. `llama3.2`, `qwen2.5:7b`).
3. Does `OLLAMA_MODEL` match a listed name (exact or `name:tag`)? Watch the console warnings.
4. Is `OLLAMA_BASE_URL` reachable and ending in `/v1`?

## Notes

- Tools (booking, availability) ONLY work with a real LLM. In `fallback` the bot can answer FAQ/services/address by keywords but cannot book.
- Never hardcode `OPENAI_API_KEY`; keep it in `.env` / secret store, never in the frontend.
