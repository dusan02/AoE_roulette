# AoE IV Roulette – Project Info

## Build & Dev Commands
- `npm run dev` – Start Vite dev server (http://localhost:5173)
- `npm run build` – TypeScript check (`tsc -b`) + Vite production build
- `npm run lint` – ESLint (includes React Compiler rules)
- `npm run preview` – Preview production build

## Architecture
- **Frontend**: React 19 + Vite + TypeScript + Tailwind CSS + Zustand
- **Backend**: Vercel serverless functions in `api/` using Neon Postgres (`@neondatabase/serverless`)
- **No auth** — the app is open (no login). API routes are unauthenticated; keep the deployment URL private
- **State**: Zustand stores in `src/store/` — settings persisted to localStorage, match/score history synced via API
- **Navigation**: Tab-based (state in `MainPage.tsx`): `roulette` | `stats` | `civs` | `strike` | `sleep`

## Database
- Schema in `db/schema.sql` — must be applied manually to Neon Postgres
- Tables: `users` (unused legacy), `matches`, `sleep_scores`
- Connection via `process.env.POSTGRES_URL` (or `DATABASE_URL` / `POSTGRES_PRISMA_URL`)

## Key Patterns
- Immutable records: `ON CONFLICT (id) DO NOTHING` for sleep scores
- React Compiler is enabled — avoid `useCallback`/`useMemo` with mutable Date dependencies (causes `preserve-manual-memoization` lint errors)
- Design: casino theme (gold/casino colors), Cinzel font, dark backgrounds
