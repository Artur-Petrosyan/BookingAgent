---
name: front-end-expert
description: Expert React (JavaScript/ESM) + Vite frontend guidance and best practices for the BookinAgent admin UI and web widget. Covers components, hooks, data fetching via api/client.js, routing (react-router-dom v7), auth context, state, performance, accessibility, and security. Use when building or reviewing anything under frontend/src.
---

# Front-End Expert

Best practices for the BookinAgent frontend: **React 18 + Vite + react-router-dom v7, plain JavaScript (ESM, `.jsx`)**. No TypeScript (per project spec). Match existing patterns in `frontend/src` (`api/client.js`, `context/AuthContext.jsx`, `pages/`, `components/`).

## Project conventions (follow these first)

- All API calls go through the shared `api()` helper and grouped objects (`authApi`, `tenantApi`, `superApi`, `widgetApi`, `paymentApi`) in `frontend/src/api/client.js`. Do NOT call `fetch` directly from components — add a method to the right group instead.
- Auth state comes from `useAuth()` (`context/AuthContext.jsx`). The JWT lives in `localStorage` under `token`; `api()` attaches it automatically.
- Config via Vite env only: `import.meta.env.VITE_*`. Never hardcode URLs/keys.
- File naming: components/pages in PascalCase `.jsx`; one component per file; pages in `pages/`, reusable UI in `components/`.

## Component best practices

- Function components + hooks only. Keep components small and focused; extract reusable logic into custom hooks (`useXxx`).
- Derive state, don't duplicate it. Compute values during render instead of storing redundant state.
- Lift state only as high as needed; colocate state with the component that uses it.
- Always provide a stable, meaningful `key` in lists (never the array index when items can reorder/insert).
- Keep JSX declarative; push branching/formatting into small helpers, not deep inline ternaries.

## Hooks rules

- Call hooks unconditionally at the top level (no hooks in conditions/loops).
- `useEffect` dependency arrays must list every referenced value; don't lie to the linter. Use it for synchronization/side effects, not for deriving render values.
- Clean up effects (abort fetches, clear timers, remove listeners) in the returned cleanup function.
- Memoize expensive computations with `useMemo` and stable callbacks with `useCallback` — but only when there's a real cost or a referential-equality dependency. Don't over-memoize.

## Data fetching pattern

Use the shared client and handle the three states explicitly: loading / error / data.

```jsx
import { useEffect, useState } from 'react';
import { tenantApi } from '../api/client.js';

export default function BookingsPanel() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    tenantApi
      .bookings()
      .then((data) => { if (active) setBookings(data.bookings); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading) return <p>Загрузка…</p>;
  if (error) return <p role="alert">{error}</p>;
  return <ul>{bookings.map((b) => <li key={b._id}>{/* ... */}</li>)}</ul>;
}
```

- `api()` already throws on non-2xx with `data.error` — catch and surface a friendly message; never swallow errors silently.
- Guard against setting state after unmount (the `active` flag above) to avoid race conditions and warnings.
- Add new endpoints to `api/client.js`, not inline in components.

## Routing (react-router-dom v7)

- Define routes centrally in `App.jsx`. Use `Link`/`NavLink` for navigation, not `<a href>` (avoids full reloads).
- Protect admin routes by checking `useAuth()` (`user`, `loading`) and redirecting unauthenticated users to `/login` once `loading` is false.
- Read URL params with `useParams`, query strings with `useSearchParams`.

## State management

- Prefer local `useState` + Context for cross-cutting concerns (auth). Don't reach for a global store; the app is small.
- Keep Context values stable; split contexts by concern to avoid unnecessary re-renders.
- For complex state with many transitions (multi-step booking widget, forms), prefer `useReducer` over many `useState` calls — it centralizes transitions and is easier to test.
- Never mutate state directly. Create new objects/arrays (`setItems((prev) => [...prev, item])`); mutating in place won't re-render and causes subtle bugs.

## Component composition

- Favor composition over configuration: pass `children` and small focused props instead of one component with a dozen boolean flags.
- Extract a reusable presentational component when the same markup appears 3+ times (buttons, modals, cards, table rows).
- Keep "container" logic (data fetching, state) separate from "presentational" markup where it improves clarity; pass data down via props.
- Avoid prop drilling more than 2–3 levels — lift to Context or restructure instead.

## Custom hooks

Extract repeated stateful logic into `useXxx` hooks. The loading/error/data fetch pattern repeats across pages — encapsulate it:

```jsx
import { useEffect, useState } from 'react';

export function useApi(fetcher, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetcher()
      .then((d) => { if (active) setData(d); })
      .catch((e) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, error };
}
```

- Custom hook names MUST start with `use` so the linter enforces hook rules.
- A hook should do one thing; compose hooks rather than building one mega-hook.

## Error boundaries

- Wrap route-level areas (and the web widget) in an error boundary so one render crash doesn't blank the whole app. Show a friendly fallback and a retry action.
- Error boundaries catch render/lifecycle errors only — they do NOT catch errors in event handlers or async code. Handle those with try/catch and the error state pattern above.

## Optimistic updates & mutations

- For quick admin actions (cancel booking, mark attendance), you may update the UI optimistically, then reconcile with the server response and roll back on failure.
- After a mutation, refetch or update local state so the UI reflects server truth — don't leave stale data.
- Disable the triggering control and show progress during the request to prevent double-submits.

## Realtime (WebSocket)

- The backend exposes an admin WebSocket hub. Open the connection in an effect and **always close it in cleanup**; never leave sockets open across unmounts.
- Reconnect with backoff on unexpected close; don't hammer the server in a tight loop.
- Treat socket messages as untrusted input: validate shape before using.

## Styling & UI

- **Styling approach: CSS Modules in LESS** (`styles.module.less`), co-located with each component/page. Global-only styles (resets, design tokens, app-wide) live in `src/styles/*.css`. Follow the folder-per-unit layout in the `front-end-architecture` skill. `less` is installed; Vite handles `.less`/`.module.less` natively.
- Import scoped styles as a module and reference classes by key:

```jsx
import styles from './styles.module.less';

export default function BookingCard({ booking }) {
  return <article className={styles.card}>{booking.clientName}</article>;
}
```

- Don't mix many styling paradigms. Create a `styles.module.less` only when the unit actually has CSS — no empty style files.
- Use a small set of shared design tokens (spacing, colors) instead of ad-hoc magic values scattered in JSX.
- Make layouts responsive (the admin UI and the widget render in different contexts); test narrow viewports.
- Prefer CSS for animation/visibility over conditionally mounting/unmounting when it avoids layout thrash.

## Code quality & maintainability

- No dead code, leftover `console.log`, or commented-out blocks in committed UI.
- Name things by intent (`isSubmitting`, `selectedBranchId`), not by type (`flag`, `data2`).
- Avoid magic numbers/strings; hoist repeated literals (statuses, routes) into named constants shared with the rest of the app where sensible.
- Keep files focused; split a page once it mixes several unrelated concerns.
- Run the Vite build (`npm run build`) before finishing a feature to catch import/build errors early.

## Testing (when added)

- The project has no frontend tests yet. If adding them, prefer a user-centric approach (React Testing Library + Vitest): assert what the user sees and can do, not implementation details.
- Test states that matter: loading, error, empty, and the happy path. Mock the `api/client.js` layer rather than `fetch` directly.

## Forms

- Controlled inputs with `value` + `onChange`. Disable the submit button while a request is in flight.
- Validate on the client for UX, but treat the server as the source of truth (backend re-validates).
- Always `e.preventDefault()` on submit; show field-level and form-level errors.

## Performance

- Code-split heavy/rarely-used pages with `React.lazy` + `<Suspense>`.
- Avoid creating new object/array/function literals in props of memoized children on every render.
- Paginate or virtualize long lists (bookings, clients, conversations) instead of rendering thousands of nodes.
- Use Vite's production build (`npm run build`) to verify bundle size; lazy-load the widget separately from the admin app where possible.

## Accessibility (a11y)

- Use semantic elements (`button`, `nav`, `label`, `table`) over clickable `div`s.
- Every input has an associated `<label>` (or `aria-label`). Interactive elements are keyboard-reachable.
- Convey errors with `role="alert"`; don't rely on color alone.
- Maintain visible focus states and logical tab order.

## Security (frontend)

- **No secrets in the frontend** (project rule): no API keys, webhook secrets, or server JWT secret in client code or `VITE_*` vars that ship to the browser.
- Don't render untrusted HTML; avoid `dangerouslySetInnerHTML`. React escapes by default — keep it that way.
- The token in `localStorage` is readable by JS — keep dependencies minimal and trusted to reduce XSS risk; sanitize any user-generated content shown in the UI.
- Build query strings with `URLSearchParams` (as in `client.js`), not manual concatenation.

## Review checklist

- [ ] Calls go through `api/client.js`, not raw `fetch` in components
- [ ] Loading / error / empty states handled
- [ ] Effects have correct deps + cleanup; no setState-after-unmount
- [ ] Stable, meaningful list keys
- [ ] Auth-gated routes check `useAuth()` and `loading`
- [ ] Controlled forms, submit disabled in flight, `preventDefault`
- [ ] Semantic HTML + labels + focus/keyboard a11y
- [ ] No secrets or hardcoded URLs; config via `import.meta.env.VITE_*`
- [ ] No `dangerouslySetInnerHTML` on untrusted data
- [ ] Heavy pages/lists code-split or virtualized
- [ ] State updated immutably; complex flows use `useReducer`
- [ ] Repeated fetch/state logic extracted into `use*` hooks
- [ ] Route-level areas wrapped in an error boundary with a fallback
- [ ] Mutations disable controls, reconcile with server, roll back on failure
- [ ] WebSocket connections closed in effect cleanup
- [ ] No dead code / leftover `console.log`; intent-revealing names
- [ ] `npm run build` passes before finishing
