# TinyHabits Architecture & Codebase Audit

## 1. Domain Model & Adaptive Goal Engine

Core domain types live in `src/types/habit.ts` and pure business logic lives in `src/utils/habitLogic.ts`.

### Local Calendar Dates
All check-ins store `date` as `YYYY-MM-DD` generated via `getLocalDateString()` using `Date.prototype.getFullYear/getMonth/getDate`. Day-to-day differences in `calculateStreaks()` are computed with `Date.UTC(y, m - 1, d)` via `diffCalendarDays()` so Daylight Saving Time (DST) transitions never distort 24-hour boundaries.

### Adaptive Goal Math (`applyAdaptiveGoal`)
- **Growth**: When `successStreak >= growThreshold`, the next goal is `min(maxGoal, max(currentGoal + 1, round(currentGoal * 1.1)))`. This ensures small goals (e.g., `1–4`) always step by at least `+1` instead of stalling due to integer rounding.
- **Recovery (Shrink)**: When `missedStreak >= shrinkThreshold`, the next goal is `max(minGoal, min(currentGoal - 1, round(currentGoal * 0.8)))`, guaranteeing at least a `-1` step down to `minGoal`.
- **Adaptation Tracking**: Every actual goal change increments `habit.adaptationCount`. For legacy records without `adaptationCount`, `countHabitAdaptations()` counts chronological `goalAtTime` transitions safely without ever returning negative counts.

### Streak Calculation (`calculateStreaks`)
- Deduplicates completed dates and sorts descending.
- `currentStreak` starts at `1` only if the newest completion is **today** or **yesterday**; otherwise `currentStreak` is `0`.
- `longestStreak` scans all historical runs and is always at least `1` when at least one completed check-in exists.

---

## 2. State Management & Persistence

- **Shared Context (`src/context/HabitsContext.tsx`)**: Wraps the application in `App.tsx` so `Index`, `Dashboard`, `Goals`, `Trends`, `Motivation`, and `Export` share a single synchronized store.
- **Offline-First Cache**: Every state mutation persists immediately to `localStorage` under `tinyhabits_data`.
- **Optional Cloud Sync (`src/lib/supabase.ts`, `src/context/AuthContext.tsx`, `supabase/schema.sql`)**:
  - When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are absent, the app runs purely locally with zero network errors.
  - When configured and authenticated, `HabitsContext` pulls user habits, merges any local-only habits (migrating them automatically on first sign-in), and upserts changes to PostgreSQL protected by `auth.uid() = user_id` Row-Level Security policies.

---

## 3. Validation & Safety Guards

All user inputs and JSON backups are validated with Zod (`src/schemas/habitSchema.ts`):
- `habitFormSchema` and `goalUpdateSchema` enforce `minGoal >= 1`, `minGoal <= baseGoal <= maxGoal`, `minGoal <= currentGoal <= maxGoal`, and `1 <= shrinkThreshold, growThreshold <= 10`.
- `habitBackupSchema` validates imported JSON files before mutating state or `localStorage`.
- `Export.tsx` resets the `<input type="file">` value after each selection and guards **Clear All Data** behind a Radix `AlertDialog`.
- `ErrorBoundary.tsx` catches unexpected runtime errors with options to reload or reset corrupted local storage.

---

## 4. Interactive 3D Visual System

Three procedural Three.js components under `src/components/three/` provide rich, live visual feedback without paid tools or external `.glb` hosting:
- **`ThreeCanvas.tsx`**: Shared WebGL lifecycle wrapper with `ResizeObserver`, `devicePixelRatio` capping (`<= 2`), ACES Filmic tone mapping, three-point studio lighting, pointer drag-to-orbit with inertia, complete geometry/material/renderer disposal on unmount, and a non-WebGL fallback UI (also keeping jsdom unit tests fast and clean).
- **`HabitGarden3D.tsx`**: Floating hexagonal terrarium island whose tree height, foliage tiers, orbiting habit crystals, and halo ring reflect live habit progress.
- **`StreakCrystal3D.tsx`**: Faceted crystal trophy on a hexagonal pedestal with orbiting spark particles that evolves across 4 streak tiers.
- **`GoalOrb3D.tsx`**: Gyroscopic core with three counter-rotating orbital rings representing Min, Base, and Max goal bounds.

---

## 5. Quality Gates & Audit Summary

Every pull request and push to `main` is verified by `.github/workflows/ci.yml`:
1. `npm run lint` (ESLint 9 with `@typescript-eslint/no-unused-vars` enforced)
2. `npx tsc --noEmit` (Strict TypeScript: `strict`, `noImplicitAny`, `strictNullChecks`, `noUnusedLocals`, `noUnusedParameters`)
3. `npm test` (Vitest + React Testing Library covering core logic, hooks, forms, cards, and export flows)
4. `npm run build` (Vite production build)
