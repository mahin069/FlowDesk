# FlowDesk — Frontend Foundation

**Everything flows together.**

FlowDesk is a premium SaaS project-management and team-collaboration platform. This
repository is the **STEP 03 frontend foundation**: a clean, scalable, production-oriented
React application that carries the completed brand identity (STEP 01) and UI/UX design
(STEP 02) into a real project structure.

> Scope note: this step establishes the **frontend foundation only**. There is no backend,
> database, authentication, payment processing or API integration. Screens are backed by
> in-memory demo data and are not yet guarded by auth.

---

## 1. Technology stack

| Concern | Choice |
|---|---|
| Framework | React 19 |
| Build tool | Vite 8 (`@vitejs/plugin-react`) |
| Language | TypeScript 7 (strict) |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) |
| Routing | React Router DOM 7 |
| Icons | Lucide React |
| Component system | shadcn/ui conventions — CVA + Radix primitives |
| Server state | TanStack Query 5 |
| Client state | Zustand 5 |
| HTTP | Axios |
| Forms | React Hook Form + Zod (`@hookform/resolvers`) |
| Charts | Recharts |
| Drag & drop | @dnd-kit (core / sortable / utilities) |
| Linting | oxlint |

---

## 2. Installation

Requires **Node.js 20+**.

```bash
cd flowdesk-app
npm install
cp .env.example .env.local   # optional — sensible defaults are built in
```

## 3. Development commands

```bash
npm run dev      # start the dev server → http://localhost:5173
npm run build    # type-check (tsc -b) + production bundle → dist/
npm run preview  # serve the production build locally
npm run lint     # oxlint
```

---

## 4. Folder architecture

```
src/
├── assets/
│   ├── images/            Static images
│   └── icons/             Static icon files
├── components/
│   ├── ui/                Design-system primitives (Button, Input, Card, Badge,
│   │                      Avatar, Checkbox, Select, Dropdown, Tooltip, Spinner …)
│   ├── common/            Composites (PageHeader, StatCard, Tabs, Modal, EmptyState …)
│   ├── layout/            App chrome (Sidebar, TopNav)
│   ├── charts/            SVG + Recharts visualisations
│   └── brand/             Logo / mark
├── features/              Feature-scoped screens & logic
│   ├── auth/              Login, Register, ForgotPassword, Zod schemas
│   ├── dashboard/         Overview
│   ├── projects/          Projects list + detail
│   ├── tasks/             My Tasks + Kanban board
│   ├── calendar/          Calendar views
│   ├── team/              Team members
│   ├── notifications/     Inbox
│   └── analytics/         Reports & analytics
├── layouts/
│   ├── DashboardLayout.tsx  Sidebar + top nav + content outlet (responsive drawer)
│   └── AuthLayout.tsx       Centered auth container with brand panel
├── pages/
│   ├── public/            Landing, NotFound
│   └── app/               Activity, Files, WorkspaceSettings, UserProfile,
│                          Billing, HelpSupport
├── hooks/                 Reusable hooks (useMediaQuery)
├── services/              Axios client + API layer entry point
├── stores/                Zustand stores (UI chrome state)
├── types/                 Shared domain types
├── lib/                   cn(), env, queryClient, formatters, demo data
├── constants/             routes.ts (canonical paths), nav.ts (navigation model)
├── routes/                AppRoutes — the single route table
├── styles/                globals.css — Tailwind v4 theme + design tokens
├── App.tsx                Root component (providers + routes)
└── main.tsx               React entry point (QueryClientProvider + BrowserRouter)
```

**Path alias:** `@/*` → `src/*` (configured in `tsconfig.app.json` and `vite.config.ts`).

---

## 5. Routing

All paths are centralised in [`src/constants/routes.ts`](src/constants/routes.ts) and wired
up in [`src/routes/AppRoutes.tsx`](src/routes/AppRoutes.tsx). Screens are code-split with
`React.lazy` + `Suspense`.

**Public**

| Path | Screen |
|---|---|
| `/` | Marketing landing page |
| `/login` | Sign in |
| `/register` | Create account |
| `/forgot-password` | Password recovery |

**Application** (nested under the `DashboardLayout`, scoped to `/app`)

| Path | Screen |
|---|---|
| `/app` | Dashboard overview |
| `/app/tasks` | My Tasks |
| `/app/projects` | All Projects |
| `/app/projects/:projectId` | Project detail |
| `/app/calendar` | Calendar |
| `/app/team` | Team Members |
| `/app/inbox` | Inbox / notifications |
| `/app/activity` | Activity timeline |
| `/app/files` | Files |
| `/app/reports` | Reports & analytics |
| `/app/settings` | Workspace settings |
| `/app/profile` | User profile |
| `/app/billing` | Subscription & billing |

Authentication guarding is intentionally **not** implemented yet — every `/app/*` route is
publicly reachable in this step.

---

## 6. Design system

The approved STEP 01 tokens live in one place: [`src/styles/globals.css`](src/styles/globals.css).
Tailwind v4 reads them from the `@theme` block, so no `tailwind.config.js` is required.

| Token | Value |
|---|---|
| Primary Navy | `#101828` |
| Secondary Indigo | `#4F46E5` |
| Accent Blue | `#3B82F6` |
| Background | `#F8FAFC` |
| Surface | `#FFFFFF` |
| Primary Text | `#101828` |
| Secondary Text | `#667085` |
| Border | `#EAECF0` |
| Success / Warning / Danger | `#12B76A` / `#F79009` / `#F04438` |

Typography is **Inter** (loaded in `index.html`), exposed as `font-sans` and a full
`text-2xs … text-5xl` scale. Colour ramps, radii, shadows, spacing and animations are all
defined as theme tokens; utility classes (`.fd-card`, `.fd-scroll`, `.fd-grid-bg`, …) sit
alongside them.

---

## 7. Environment configuration

Environment variables are read through a single typed module,
[`src/lib/env.ts`](src/lib/env.ts) (`appEnv`). Types are declared in
[`src/vite-env.d.ts`](src/vite-env.d.ts).

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | `/api` | Base URL for the FlowDesk API |
| `VITE_APP_NAME` | `FlowDesk` | Product name in the shell |
| `VITE_APP_ENV` | `development` | Environment label |

Copy [`.env.example`](.env.example) to `.env.local` to override. Never commit real secrets.

---

## 8. Data & state conventions

- **Server state** → TanStack Query. The shared `QueryClient` is created in
  [`src/lib/queryClient.ts`](src/lib/queryClient.ts) and provided in `main.tsx`.
- **HTTP** → the Axios instance in [`src/services/api.ts`](src/services/api.ts) exposes a
  normalised `ApiError`. No endpoints are implemented yet.
- **Client state** → Zustand. [`src/stores/uiStore.ts`](src/stores/uiStore.ts) holds the
  sidebar-collapse and mobile-drawer state (persisted to `localStorage`).
- **Forms** → React Hook Form with Zod resolvers (see `src/features/auth/schemas.ts`).

---

*Frontend foundation only (STEP 03). No backend, database, auth, or payments are implemented.*
