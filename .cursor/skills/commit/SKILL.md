---
name: commit
description: Write git commit messages following the Conventional Commits 1.0.0 specification (type, optional scope, description, body, footers, breaking changes). Use when creating commits, writing or rewriting commit messages, or when the user asks to commit changes.
metadata:
  version: "1.0"
  basis: "Conventional Commits 1.0.0 (https://www.conventionalcommits.org/en/v1.0.0/)"
---

# Conventional Commits

Write commit messages that follow the
[Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/)
specification. This makes history explicit, enables automated changelogs, and
drives SemVer version bumps.

## Message Structure

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

- **type** + **description** are required; everything else is optional.
- The body MUST begin one blank line after the description.
- Footers MUST begin one blank line after the body.

## Types

| Type | Use for | SemVer |
|------|---------|--------|
| `feat` | A new feature | MINOR |
| `fix` | A bug fix | PATCH |
| `docs` | Documentation only | — |
| `style` | Formatting, no code-meaning change | — |
| `refactor` | Code change that neither fixes a bug nor adds a feature | — |
| `perf` | Performance improvement | — |
| `test` | Adding or fixing tests | — |
| `build` | Build system or dependencies | — |
| `ci` | CI configuration and scripts | — |
| `chore` | Other changes that don't touch src or tests | — |
| `revert` | Reverts a previous commit | — |

## Rules (from the spec)

1. Commits MUST be prefixed with a `type`, followed by an OPTIONAL scope, OPTIONAL `!`, and a REQUIRED terminal colon and space.
2. A **scope** MAY follow the type — a noun in parentheses describing the section of the codebase, e.g. `feat(parser):`.
3. The **description** is a short summary that immediately follows the colon and space.
4. A longer **body** MAY be added after one blank line; it is free-form and MAY span multiple paragraphs.
5. **Footers** MAY follow one blank line after the body. Each footer is `Token: value` or `Token #value`; tokens use `-` instead of spaces (e.g. `Reviewed-by`), except `BREAKING CHANGE`.
6. **Breaking changes** are indicated by `!` before the `:` and/or a `BREAKING CHANGE:` footer. `BREAKING CHANGE` MUST be uppercase. A breaking change correlates with a MAJOR SemVer bump and MAY appear on any type.

## Writing Guidelines

- Keep the description in the imperative mood, lowercase, no trailing period: "add", not "added"/"adds".
- Keep the subject line concise (aim for ≤ 72 chars).
- Use the body to explain **why** and **what**, not how.
- If a commit fits more than one type, split it into multiple commits.

## Examples

**Simple feature:**
```
feat(lang): add Polish language
```

**Fix with body and footers:**
```
fix: prevent racing of requests

Introduce a request id and a reference to latest request. Dismiss
incoming responses other than from latest request.

Reviewed-by: Z
Refs: #123
```

**Breaking change with `!`:**
```
feat(api)!: send an email to the customer when a product is shipped
```

**Breaking change with footer:**
```
feat: allow provided config object to extend other configs

BREAKING CHANGE: `extends` key in config file is now used for extending other config files
```

**Revert:**
```
revert: let us never again speak of the noodle incident

Refs: 676104e, a215868
```

## Workflow

1. Inspect changes: `git status`, `git diff`, `git diff --staged`.
2. Group related changes; if there are multiple unrelated concerns, make separate commits.
3. Pick the most accurate `type` and an optional `scope`.
4. Write the description (imperative, concise), add a body if context is needed, and add footers for breaking changes or references.
5. Commit via a HEREDOC to preserve formatting:

```bash
git commit -m "$(cat <<'EOF'
feat(scope): short description

Optional body explaining the why.
EOF
)"
```

## Source

- [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/)
