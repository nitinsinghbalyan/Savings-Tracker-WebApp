# Savings tracker

Personal finance + savings goals PWA, growing into a personal health and workout tracker (Garmin sync).
React 19 + Vite 8 + Tailwind v3 (JSX, no TypeScript) + Supabase (Postgres, Auth, RLS). Vercel serverless functions in `api/`.
Live at `savings-tracker-azure.vercel.app`. GitHub `nitinsinghbalyan/Savings-Tracker-WebApp`, branch `master`.

## Start here
- `project-memory/` is the source of truth (README explains the files). Before work, skim `error-history.md` (Prevention column), `architecture.md` (SQL migrations status) and the last few `changelog.md` entries (their "Not done" items may still be open).
- To finish work (verify, update memory, commit, deploy, push), use the `/ship` skill in `.claude/skills/ship/`.
- Every commit that changes code also adds a `changelog.md` entry; a fixed bug also gets an `error-history.md` row whose Prevention is a check someone can actually run. A hook blocks commits that skip the changelog.

## Rules that prevent repeat incidents
- **Declare before use.** A `useMemo`, helper or derived value placed above the `useState` it reads throws at render and blanks the tab while `vite build` stays green. ESLint `no-use-before-define` and the lint-on-edit hook catch this.
- **Check the first paint**, not only states after a click. Never `lazy()` the default route or its above-the-fold chart.
- **A broken tab is often a missing Supabase migration.** Check `architecture.md` → SQL migrations (status) before blaming code. New migrations must degrade gracefully when not yet applied, and go in the changelog as manual follow-up (DDL can't run with the anon key).
- **After a mutation, invalidate the cache period the Activity tab uses** (honour the profile's `monthStartDay`).
- **Stage specific paths. Never `git add -A` or `git add .`** (it once staged `.env`); a hook blocks both. Never edit `.env`.

## Commands
- `npm run dev` (Vite on 5173), `npm run lint`, `npx vite build`. No test suite yet.
- Builds take 4 to 14 minutes and commits have exceeded 6 minutes: run both in the background and read the log (`> /tmp/build.log 2>&1; echo EXIT:$?`).
- `npm run lint` has older errors in some files; the edit hook reports only the blank-screen rules (`no-use-before-define`, `no-undef`, `react-hooks/rules-of-hooks`).
- On Windows use `dev.cmd` / `build.cmd` (PowerShell blocks `npm.ps1`) and `;` instead of `&&`.

## Working with Nitin
- Never type his credentials. Screens past sign-in need him to sign in on the preview tab; say which screens you verified and which you couldn't.
- If a change contradicts a logged decision in `decisions.md`, raise it before shipping.
