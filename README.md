# TinyHabits — Adaptive Habit Tracker with Interactive 3D Visuals

TinyHabits is an offline-first, privacy-respecting habit-tracking web application built with React 18, TypeScript, Tailwind CSS, shadcn/ui, and Three.js. Instead of rigid daily targets that break down after a bad week, TinyHabits automatically adapts each habit's goal within your configured safety bounds based on your real performance.

**Live demo:** https://tinyhabits-personalhabitcoach.netlify.app/

---

## Features

### Adaptive Goal Engine
- **Automatic growth & recovery**: Goals scale up by `+10%` (minimum `+1`) after consecutive successes up to your `maxGoal`, and scale down by `-20%` (minimum `-1`) after consecutive misses down to your `minGoal`.
- **Local-calendar date accuracy**: All daily check-ins, streaks, and 30-day trend windows use your local calendar date (`YYYY-MM-DD`) rather than UTC, preventing midnight timezone drift.
- **Idempotent daily check-ins with Undo**: Log a habit as **Done** or **Missed** (with an optional daily note), view recent notes history on each card, or click **Undo** to revert today's log and restore the prior goal.

### Organization, Analytics & Interactive 3D Visuals
- **Categories, accent colors, filters & search**: Tag habits with categories and custom accent colors, then filter by status (`All`, `Active Streaks`, `Thriving`, `Struggling`), category, or search text.
- **Interactive procedural 3D scenes** (powered by Three.js — 100% free, zero external 3D asset accounts required):
  - **3D Habit Terrarium (`HabitGarden3D`)**: Floating low-poly island on the Home page that evolves across growth stages (`Ready to Plant` → `Sprouting` → `Flourishing` → `Thriving Grove`) with orbiting habit crystals colored by your active habits. Drag to rotate.
  - **3D Streak Crystal Trophy (`StreakCrystal3D`)**: Faceted milestone crystal on the Motivation page that upgrades across four tiers (`Emerald Seedling`, `Sapphire Momentum`, `Amber Flame`, `Amethyst Master`) as your combined streak grows.
  - **3D Adaptive Goal Balance Orb (`GoalOrb3D`)**: Gyroscopic 3D orb on the Goals page visualizing your min floor, base target, and max ceiling bounds.
- **Analytics Dashboard & 30-Day Trends**: Recharts visualizations for success rates, active streaks, completions vs. misses, adaptive goal bounds, and 30-day daily timelines (distinguishing completed, missed, and unlogged days).

### Persistence, Validation & Reliability
- **Offline-first LocalStorage + optional Supabase cloud sync**: Works immediately in the browser with zero account required. When Supabase environment variables are configured, users can sign up/sign in to sync habits across devices (with automatic local-to-cloud migration on first sign-in and per-user PostgreSQL Row-Level Security).
- **Zod schema validation & confirmation guards**: All habit forms, goal edits, contact submissions, and JSON backup imports are validated with Zod. Destructive actions (**Clear All Data**) require explicit `AlertDialog` confirmation.
- **Strict TypeScript, ErrorBoundary & SPA routing**: Strict compiler checks (`strict: true`), top-level React `ErrorBoundary` with recovery options, dark/light theme support, and Netlify SPA redirect configs (`netlify.toml`, `public/_redirects`).

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, TypeScript (strict mode), Vite 5, React Router 6 |
| Styling & UI | Tailwind CSS, shadcn/ui (Radix UI primitives), Lucide Icons |
| 3D Graphics | Three.js (procedural WebGL meshes, studio lighting, drag-to-orbit) |
| Charts | Recharts |
| Validation | Zod |
| Persistence | Browser LocalStorage (default) + optional Supabase Auth & PostgreSQL (`@supabase/supabase-js`) |
| Testing & CI | Vitest, React Testing Library, jsdom, ESLint 9, GitHub Actions |

---

## Getting Started

### Prerequisites
- **Node.js** `>= 20`
- **npm** `>= 10` (this repository standardizes on `npm` with `package-lock.json`)

### Local Installation & Development

```bash
# 1. Clone the repository
git clone https://github.com/HarryMofoka/Tiny-Habits.git
cd Tiny-Habits

# 2. Install dependencies
npm install

# 3. (Optional) Configure Supabase for cloud authentication & sync
cp .env.example .env.local
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then apply supabase/schema.sql

# 4. Start the development server (http://localhost:8080)
npm run dev
```

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server on port `8080` |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across the codebase |
| `npx tsc --noEmit` | Run strict TypeScript type-checking |
| `npm test` | Run the Vitest unit & component test suite |
| `npm run test:watch` | Run Vitest in watch mode |

---

## Optional Cloud Sync Setup (Supabase)

TinyHabits works completely offline without any backend. To enable optional user accounts and multi-device sync:

1. Create a free project at [supabase.com](https://supabase.com).
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor to create the `habits`, `habit_completions`, and `contact_messages` tables with Row-Level Security (RLS) policies.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `.env.local` (or your hosting provider's environment variables).

---

## Project Structure

```text
Tiny-Habits/
├── .github/workflows/ci.yml      # Lint, strict typecheck, test, and build CI pipeline
├── docs/ARCHITECTURE.md          # Detailed system architecture & audit notes
├── public/
│   └── _redirects                # Static host SPA fallback routing
├── supabase/
│   └── schema.sql                # Optional PostgreSQL tables & RLS policies
├── src/
│   ├── components/
│   │   ├── three/                # Procedural Three.js 3D components (HabitGarden3D, StreakCrystal3D, GoalOrb3D)
│   │   ├── ui/                   # shadcn/ui primitives
│   │   ├── AddHabitModal.tsx     # Zod-validated habit creation/edit dialog
│   │   ├── AuthModal.tsx         # Optional Supabase sign-in/sign-up modal
│   │   ├── ErrorBoundary.tsx     # Top-level crash recovery UI
│   │   ├── HabitCard.tsx         # Interactive habit card with notes, undo & a11y
│   │   └── Navigation.tsx        # Responsive navbar & accessible mobile drawer
│   ├── context/
│   │   ├── AuthContext.tsx       # Optional Supabase session management
│   │   └── HabitsContext.tsx     # Shared offline-first habit state & cloud sync
│   ├── hooks/                    # useHabits, useTheme, useToast
│   ├── lib/                      # supabase client & Tailwind class helpers
│   ├── pages/                    # Index, Dashboard, Goals, Trends, Motivation, Export, Settings, Contact, etc.
│   ├── schemas/                  # Zod schemas for forms and JSON backup imports
│   ├── types/                    # Core TypeScript domain types
│   └── utils/                    # Adaptive goal algorithm, streaks & local date helpers
├── netlify.toml                  # Netlify build & SPA redirect configuration
└── vitest.config.ts              # Vitest + jsdom test configuration
```

For deeper technical details on the adaptive algorithm, state synchronization, 3D rendering lifecycle, and security model, see [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## Deployment

This repository includes both `netlify.toml` and `public/_redirects` so client-side React Router routes (`/dashboard`, `/goals`, `/trends`, etc.) resolve cleanly on direct navigation and browser refresh.

```bash
npm run build
# Deploy the generated dist/ directory to Netlify, Vercel, or any static host
```

---

## License

MIT — see [`LICENSE`](LICENSE) for details.

Built by [Harry Mofoka](https://www.linkedin.com/in/harry-mofoka).
