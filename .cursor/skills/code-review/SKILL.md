---
name: code-review
description: Review code changes for design, correctness, security, tests, and readability following industry best practices (Google Engineering Practices, OWASP). Language- and framework-agnostic. Use when reviewing pull requests, diffs, branches, or staged changes, or when the user asks for a code review.
metadata:
  version: "1.0"
  basis: "Google Engineering Practices, OWASP Secure Code Review Cheat Sheet"
---

# Code Review

Language- and framework-agnostic review workflow. Built on Google's Engineering
Practices and the OWASP Secure Code Review Cheat Sheet.

## Guiding Principle

The goal is to keep **overall code health improving**, not to demand perfect
code. Approve a change once it definitely improves the codebase, even if it
isn't perfect. Technical facts and engineering principles overrule personal
preference; on pure style, the project's style guide and existing conventions
are the authority. Critique the code, not the author.

## Workflow

1. Read the PR description/intent first — understand *what* the change is for and *why*.
2. Get the diff: `git diff`, `git diff --staged`, or `git diff <base>...HEAD`.
3. Review **every changed line** with enough surrounding context. Don't assume code inside an unread function is correct.
4. Walk the checklists below in priority order: **Design → Correctness → Security → Tests → Readability → Style**.
5. Report findings in the format under "Providing Feedback".

Keep individual reviews focused; if a diff exceeds ~400 lines, note that splitting it would improve review quality.

## 1. Design & Architecture (most important)

- [ ] The change is well-designed for the problem and fits the existing system.
- [ ] It belongs here (not in a library / different layer / different service).
- [ ] No unnecessary coupling; abstractions are clear; logic lives at the right level.
- [ ] Not over-engineered for current needs, and not solving a problem that doesn't exist yet.
- [ ] Public APIs / interfaces are minimal and hard to misuse.

## 2. Correctness & Functionality

- [ ] Does what the author intended, and that intent is good for end users and future developers.
- [ ] Edge cases handled: empty/null inputs, large inputs, unexpected types, boundary values.
- [ ] Error/exception paths handled deliberately; failures don't leave inconsistent state.
- [ ] Concurrency: no race conditions, deadlocks, or unsafe shared mutable state.
- [ ] Async/await, promises, callbacks complete and aren't silently swallowed.
- [ ] Resource handling: connections, files, streams, locks are released.

## 3. Complexity

- [ ] No line, function, or class more complex than it needs to be ("can it be understood quickly?").
- [ ] No speculative generality ("we might need this later").
- [ ] Control flow is straightforward; deep nesting / long parameter lists flagged.

## 4. Security (OWASP-aligned)

- [ ] **Input validation**: untrusted input validated server-side with allowlists; never trust client-side checks.
- [ ] **Injection**: parameterized queries / prepared statements; no string-built SQL, shell, or query operators from user input; no `eval` on untrusted data.
- [ ] **Output encoding**: context-appropriate escaping to prevent XSS and similar.
- [ ] **AuthN/AuthZ**: every protected action checks authentication *and* authorization (can *this* user do *this*?); default-deny; no horizontal/vertical privilege escalation.
- [ ] **Secrets**: no hardcoded keys/passwords/tokens; secrets come from env/secret store; none exposed to the frontend or committed.
- [ ] **Sensitive data**: passwords, tokens, PII not logged; logs sanitized; strong, current crypto only.
- [ ] **Path/SSRF/file**: file paths and URLs validated against traversal and server-side request forgery.
- [ ] **Dependencies**: new packages are reputable and necessary; no obviously suspicious additions.

## 5. Tests

- [ ] Tests added/updated in the same change as the production code.
- [ ] Coverage is appropriate (unit / integration / e2e) including failure and edge cases.
- [ ] Tests assert real behavior, not just that code runs; they fail when the code breaks.
- [ ] Tests are deterministic and maintainable, not brittle or overly complex.

## 6. Naming, Readability & Comments

- [ ] Names fully communicate intent without being needlessly long; consistent terminology.
- [ ] A new reader can follow the code without decoding it line by line.
- [ ] Comments explain **why**, not **what**; no stale or misleading comments.
- [ ] No magic numbers/strings; named constants used where it aids clarity.
- [ ] Public behavior changes have updated docs where the project keeps them.

## 7. Consistency & Hygiene

- [ ] Follows the project's existing patterns, style guide, linters, and formatters.
- [ ] No dead code, leftover debug logging, commented-out blocks, or unrelated changes mixed in.
- [ ] Large mechanical refactors are separated from logic changes.

## Providing Feedback

Explain the *why* behind each comment. Group findings by file and reference
`path:line`. Label severity so the author can prioritize:

- 🔴 **Blocking** — must fix before merge (security hole, auth bypass, data loss, broken behavior).
- 🟡 **Suggestion** — should improve (missing validation, edge case, weak test, design smell).
- 🟢 **Nit / Optional** — minor polish; explicitly non-blocking.

Also call out what's done well. End with a verdict and counts:

```
Verdict: Approve | Approve with comments | Request changes
Blocking: N · Suggestions: N · Nits: N
```

If the change is solid, say so plainly — don't invent nits to seem thorough.

## Sources

- Google Engineering Practices — [The Standard of Code Review](https://google.github.io/eng-practices/review/reviewer/standard.html), [What to look for](https://google.github.io/eng-practices/review/reviewer/looking-for.html)
- [OWASP Secure Code Review Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secure_Code_Review_Cheat_Sheet.html)
