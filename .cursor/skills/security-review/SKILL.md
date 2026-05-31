---
name: security-review
description: Security review tailored to BookinAgent (multi-tenant Node/Express/MongoDB + Mastra AI + React). Covers secrets, tenant isolation, auth, injection, AI/LLM safety, and the user's security rules. Use when reviewing changes for security or auditing the backend/frontend.
---

# Security Review (BookinAgent)

Project-specific security pass for a multi-tenant booking SaaS. Aligns with the user's standing rules: secure development, secure MCP usage, JS/TS security best practices, no secrets in frontend, no unsafe system commands.

## Priority checklist

### 1. Secrets & config
- [ ] No hardcoded keys/tokens/passwords. Secrets come from `backend/src/config/env.js` / `.env` only.
- [ ] **No secrets in frontend** (`frontend/`): no API keys, JWT secrets, webhook secrets, or `OPENAI_API_KEY` shipped to the client.
- [ ] `.env` not committed; `.env.example` has placeholders only.

### 2. Tenant isolation (see `multitenancy-guard` skill)
- [ ] Every tenant query/update/delete scoped by `businessId`.
- [ ] Id lookups use `findOne({ _id, businessId })`, not `findById`.
- [ ] `business_admin` cannot set `businessId` from input; only `super_admin` crosses tenants.

### 3. AuthN / AuthZ
- [ ] Protected routes use `tenantContext` (auth + scope) or explicit `authenticate`.
- [ ] Admin-only actions gated by `requireRole(...)` / `requireBusinessAccess`.
- [ ] JWT verified with `env.jwtSecret`; inactive users rejected (`isActive`).
- [ ] Default-deny: unknown role → 403.

### 4. Injection & input validation
- [ ] User input validated server-side (zod in AI tools / explicit checks in routes).
- [ ] No MongoDB operator injection: don't pass raw `req.body`/`req.query` objects straight into query filters where an attacker could inject `$`-operators; validate/cast types.
- [ ] No `eval`/`Function` on untrusted data; no string-built shell commands (**no unsafe system commands** rule).

### 5. AI / LLM safety
- [ ] LLM tool `execute` always scopes by trusted `ctx.businessId`, never by free-text from the user.
- [ ] Agent answers factual data only from injected BUSINESS DATA (prompt already constrains this) — verify changes don't let it invent prices or leak other tenants' data.
- [ ] Tool outputs returned to the model contain no secrets/PII beyond what's needed.
- [ ] MCP usage (if added) follows secure MCP practices: least privilege, validated args.

### 6. Payments (see `payment-webhook-security` skill)
- [ ] Webhook secret verified; confirmation idempotent; no double-charge race.

### 7. Sensitive data & logging
- [ ] Passwords stored hashed (`bcryptjs`); never logged.
- [ ] No tokens/PII (phone, email) in logs.
- [ ] Error responses don't leak stack traces / internal details to clients.

### 8. Dependencies & transport
- [ ] New packages reputable and necessary.
- [ ] CORS configured intentionally; no `*` with credentials.

## Output

Group findings by file with `path:line` and severity:
- 🔴 **Blocking** — secret leak, tenant data leak, auth bypass, injection, double-charge.
- 🟡 **Suggestion** — weak validation, missing role check, risky logging.
- 🟢 **Nit** — minor hardening.

End with: `Verdict + Blocking/Suggestions/Nits counts`.
