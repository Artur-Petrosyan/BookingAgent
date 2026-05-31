---
name: front-end-architecture
description: Map of the BookinAgent frontend (React 18 + Vite + react-router-dom v7) — folder/file layout, data fetching, auth, the folder-per-unit structure conventions, CSS Modules in LESS, and component decomposition rules. Use to orient in `frontend/src`, to locate where a frontend change belongs, or when adding/splitting components and pages.
---

# Frontend Architecture

BookinAgent's frontend is the **React admin UI** (business admins manage everything) plus a **public booking widget** and a payment landing page.

**Frontend stack:** React 18 + Vite + react-router-dom v7. Plain JavaScript (ESM), no TypeScript.

> For the backend/API, see the `backend-architecture` skill.

## Layout (`frontend/src/`)

```
src/
├── main.jsx                # React root
├── App.jsx                 # routes (react-router-dom v7)
├── api/client.js           # ALL HTTP via api() + grouped APIs (authApi, tenantApi, superApi, widgetApi, paymentApi)
├── context/AuthContext.jsx # auth state, JWT in localStorage, useAuth()
├── components/
│   ├── Layout.jsx          # admin shell/nav
│   └── Calendar.jsx        # calendar UI
└── pages/                  # one page per route
    ├── LoginPage, DashboardPage, BookingsPage, CalendarPage,
    ├── ServicesPage, SpecialistsPage, ClientsPage, FaqPage,
    ├── InboxPage, AgentTestPage, SuperAdminPage   # admin
    ├── WidgetPage          # public embeddable booking widget
    └── PayPage             # payment landing (/pay/:ref)
```

- Components never call `fetch` directly — they use a method on a group in `api/client.js`.
- Admin routes are auth-gated via `useAuth()`; `WidgetPage`/`PayPage` are public.

## Structure conventions (target for new code)

New frontend code follows a **folder-per-unit** layout. Each component/page lives in its own folder named after it, with co-located styles. Styling uses **CSS Modules in LESS** (`*.module.less`); `less` is a dev dependency.

```
src/
├── api/
│   └── <name>.js                      # API modules, one file per domain (api/client.js, ...)
├── styles/
│   └── <name>.css                     # GLOBAL styles only (resets, tokens, app-wide)
├── components/                        # GLOBAL reusable components (used by 2+ pages)
│   └── ComponentName/
│       ├── ComponentName.jsx          # (or .js) — the component
│       └── styles.module.less         # only if the component has its own CSS
└── pages/
    └── PageName/
        ├── PageName.jsx               # the page (route target)
        ├── styles.module.less         # page styles (only if needed)
        └── components/                # components used ONLY by this page
            └── ComponentName/
                ├── ComponentName.jsx
                └── styles.module.less # only if that component has CSS
```

**Placement rules:**

- **Global component** (reused across pages) → `components/ComponentName/ComponentName.jsx`.
- **Page** → `pages/PageName/PageName.jsx`.
- **Page-local component** (used by one page only) → `pages/PageName/components/ComponentName/ComponentName.jsx`. Promote it up to global `components/` only once a second page needs it.
- **API** → `src/api/<name>.js`.
- **Global styles** → `src/styles/<name>.css`. **Component/page styles** → co-located `styles.module.less` next to the unit.
- A `styles.module.less` file is created **only when the unit actually has CSS** — don't add empty style files.

**Conventions:**

- Folder and component file share the same PascalCase name (`BookingCard/BookingCard.jsx`).
- Import scoped styles as a module: `import styles from './styles.module.less';` then `className={styles.card}`. Global CSS is imported once (e.g. in `main.jsx`).
- `.jsx` for components with JSX; `.js` only for non-JSX modules.

**Component decomposition (keep components small):**

- Split large components into **smaller, logical** components — each component should do **one thing** and stay small and readable. A page should compose small components, not be one giant component.
- Treat a component as **too big** when it hits warning signs: more than ~150–200 lines, JSX nested more than ~3–4 levels deep, more than ~3–4 `useState`/`useEffect` hooks, repeated JSX blocks (lists/cards/rows), or a name that needs "and" to describe it.
- Extract by **responsibility**: pull each cohesive UI piece (a card, a row, a form section, a toolbar, a modal, a list item) into its own component with a clear name and a small, explicit props contract.
- Page-local extracted components go in `pages/PageName/components/ComponentName/`; promote to global `components/` only when a second page needs them (see placement rules above).
- Move non-trivial logic out of JSX: extract reusable logic into custom hooks (`useXxx`) or helper functions so components stay declarative.
- Prefer **composition over giant conditionals** — small components with props are easier to read, test, and reuse than one component with many branches.

> Existing files are still flat (`pages/CalendarPage.jsx`, `components/Layout.jsx`). Apply this convention to **new** units; migrate existing ones opportunistically, not in bulk.

## Where to make a frontend change (decision guide)

| You want to… | Go to | Related skill |
|--------------|-------|---------------|
| Add/change a page | `pages/PageName/PageName.jsx` | `front-end-expert` |
| Add a reusable component | `components/ComponentName/` | `front-end-expert` |
| Add a page-local component | `pages/PageName/components/...` | `front-end-expert` |
| Call the API | a group in `api/client.js` | `front-end-expert` |
| Touch auth/JWT state | `context/AuthContext.jsx` (`useAuth()`) | `front-end-expert` |
| Build/review frontend | `frontend/src/` | `front-end-expert` |
| Security review | frontend | `security-review` |
