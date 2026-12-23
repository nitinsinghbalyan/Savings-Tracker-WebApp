# Decision Log

**Last updated:** 2026-12-23 (v0.50)

| Date | Decision | Rationale | Alternatives considered |
|------|----------|-----------|-------------------------|
| 2026-12-14 | A sleep goal is an **average hours per night** over its window | The New goal screen measures sleep in h/night; an average is stable and needs no per-night threshold | Count nights over a threshold |
| 2026-12-14 | On-track rule: sums compare with the share of the window gone; averages with the target; weight is behind when moving the wrong way or needing more than 1 kg/week | Simple, honest, explainable in one status line built from real numbers | Linear forecasts (noisy early in a window) |
| 2026-12-14 | One weight reading per day; logging again that day replaces it | Matches how a scale is used; keeps goal maths simple | Many readings per day with an average |
| 2026-12-14 | Hand-added workouts live in `health_workouts` with `source = 'manual'` | No migration; every Health screen and goal already reads that table; Garmin rows can never be edited | A separate table (every reader would need a union) |
| 2026-12-14 | Weight goals take Year or Date only | Reaching a weight is a one-off with a deadline, not a weekly repeat | Allow all periods (meaningless "reach 74 kg each week") |
| 2026-12-14 | Health saves fire a module-level data event the sync provider listens to | The + sheet is outside the provider; open screens must refetch after a save | Lift the provider above the bottom bar (wider re-renders) |
| 2026-12-14 | Health screens use the app's tokens, not the design canvas palette | Keeps dark mode and the rest of the app consistent; the canvas's pastel tiles map to the existing tint pairs | Copy the canvas hexes (no dark mode, a second palette to maintain) |
| 2026-12-14 | Bottom bar becomes Money · + · Health · More; Money remembers the last money tab | User's choice ("as designed"). The four money tabs stay reachable from the top segmented tabs | Keep four money tabs and add Health as a fifth (crowded at 375px) |
| 2026-12-14 | Garmin sync is **per dataset**: one 429 makes a partial sync, not a failed one, and only answered datasets' columns are written | Session 97's phone report: one rate-limited endpoint blanked the whole sync. Writing only answered columns keeps yesterday's HRV when HRV is limited today | All-or-nothing sync (loses good data); write every column (blanks saved values with null) |
| 2026-12-14 | History import = one extra page of 100 activities per sync until a short page | Progress needs past years, but Garmin's limits are unpublished, so one call per sync stays gentle | Import everything on the first sync (likely 429s) |
| 2026-12-14 | Health ships in two phases; Activity detail uses summary data until FIT parsing | User's choice. FIT parsing (map, splits, zones) is a separate, larger piece | One big release |
| 2026-12-14 | Key expiry is a date the user types | Garmin's API does not expose the key's expiry | Guess one year from first sync |
| 2026-12-13 | Garmin sync uses **range endpoints** and always re-reads the **last 30 days** (4 calls per sync) | The per-day loop hit Garmin's rate limit on the first sync. Re-reading 30 days is still 4 calls, picks up values Garmin revises after a watch sync, and repairs rows stored with an older mapping without a backfill job | Incremental per-day sync from the last synced date (90 calls on first run, blank rows never repaired); a separate one-off backfill |
| 2026-12-13 | Garmin data comes in through Garmin's official **Personal API key**, pulled by a Vercel Function | Free for any Garmin Connect account since Oct 2026, no partner approval, own-use terms fit a personal tracker. The key stays in a Vercel env var the user adds themselves; it never reaches the browser, the repo or the chat | Unofficial `garminconnect`-style libraries that log in with the Garmin password (breaks on MFA/captcha, against terms, stores a password); Garmin Health API partner programme (business approval, webhooks — overkill for one user) |
| 2026-12-13 | The sync runs **as the signed-in user**: the function verifies the Supabase JWT and writes through a client carrying it, so RLS (`user_id = auth.uid()`) applies | No service-role key means no new secret that can bypass RLS, and a forged request can only ever write the caller's own rows | Service-role key in Vercel (needed later for a scheduled sync with nobody signed in) |
| 2026-12-13 | No scheduled sync yet: auto-sync on opening Health if the last sync is over 6 h old, plus **Sync now** | A schedule has no user JWT, so it would need the service-role key (above). Opening the page is often enough for a proof of connection | Vercel Schedule + service-role key; client polling |
| 2026-12-13 | Apple Health **deferred** | User's choice. There is no web API: it needs an iPhone app (e.g. Health Auto Export) POSTing JSON to an endpoint we would add | Build the import endpoint now |
| 2026-12-13 | Garmin endpoint paths kept in **one map** with a `?probe=1` mode | Garmin's Swagger docs were unreachable from the build sandbox, so the paths are best-known, not verified. Probe returns status codes and field names only (never values or the token), so they can be fixed in one place after the first deploy | Guess silently and debug from empty tables |
| 2026-10-28 | Frequent categories = a **separate row on top, duplicated** in the full list below | User's choice. The grouped list never moves, so muscle memory for its positions survives; the Frequent row is a shortcut, not a reorder | Move frequent chips out of their groups (no duplicates, but positions shift as usage changes); re-sort every group by use |
| 2026-12-07 | Ledger **Expense** chip excludes savings rows; new **Savings** chip lists them | The user asked to *separate* savings, income and expenses, and the Month summary already counts savings apart from expenses. Overlapping chips would make the two tabs disagree | Keep Expense as every expense and add Savings as a subset (overlap); a server-side savings query (needs a category join filter, and an extra query for a client-side split) |
| 2026-12-07 | Refetch goals and accounts (and mark transactions stale) when the app is **visible again after being hidden for 30 s or more** | The app is used on more than one device (phone and iPad, and a shared account), and goals were loaded once per page load. A foreground refetch is bounded (one fetch per return) and needs no new infrastructure | Supabase Realtime subscriptions (live, but a new always-on channel and RLS surface for a two-person app); polling (wasteful, and unbounded over a long session); refetch on every visibility change (refetches on each quick app switch) |
| 2026-11-13 | Frequent row cap **6 → 12**; ≥ 2 uses kept | User asked for more than 6 and chose 12 over 9; keeping the ≥ 2-use floor keeps one-offs out. Four rows at 375px | 9 (smaller bump); 12 including single uses (fills faster but noisier) |
| 2026-10-28 | Usage = **last 90 days, ≤ 500 rows, ≥ 2 uses, top 6** (*top 6 superseded 2026-11-13: now 12*), fetched from Supabase each time Add opens | Cross-device and always current; bounded per the "no unbounded queries" rule; ≥ 2 keeps one-off categories out; 6 fits two rows at 375px. A failed fetch hides the row | The month already loaded on the Ledger (empty early in a month, and filtered by the type chip); per-device localStorage counts (start empty, differ between phone and laptop) |
| 2026-10-12 | For **expenses, a goal is a category**: one picker, mutually exclusive, the goal's linked savings category is applied on save | User: "Goal and category are essentially the same" — making them also pick e.g. Equity was a redundant second choice. The goal↔category link already existed (one savings category per goal), so this is UI plus one resolve step, no schema change | Keep two sections and auto-select the goal's category (still two concepts on screen); hide categories when a goal is picked |
| 2026-10-12 | **Income** keeps category-required with an optional "Also add to a goal" row | A goal's linked category is an expense/savings category, so it cannot stand in for an income category | Allow a goal alone for income (would file income under an expense category) |
| 2026-10-12 | **12 colours for categories, 6 for goals and accounts** | The user wanted more pastel shades. Only `categories.color` gets the wider CHECK; goals and accounts keep theirs, so their pickers use `GOAL_ACCOUNT_COLOR_PALETTES`. Goal-linked categories inherit a base colour from the goal, so they always fit | Widen all three CHECKs (more migration surface for no request); generate shades per category from a hash (not user-choosable) |
| 2026-10-12 | The new colours **degrade to a base fallback** when the migration is missing, with a toast; never a failed save | Matches the "optional migrations must degrade, never block" rule. The user can't apply DDL from the app (anon key only) | Hide the six new swatches until a capability probe passes (an extra startup request) |
| 2026-10-12 | Chip selection = deeper pastel + coloured ring + **✓ replacing the icon** | Twelve pastels make "selected" ambiguous by colour alone; the ✓ carries the state | Solid filled chip with white text (loses the pastel look the user asked for) |
| 2026-10-12 | Mobile header: **the active tab is the title**; one row; **supersedes** 2026-09-07's two-row header with five 11px pills | User request. Saves ~50px of sticky chrome and removes the Summary/Month, Activity/Ledger, Settings/More naming mismatch. A real `<h1>` stays for screen readers | Icon tab bar with a compact title; collapse-on-scroll |
| 2026-10-10 | Category icons: a curated **static** Lucide set keyed by stable string ids in the existing `categories.icon` column; name-based default when null | No migration (column exists since phase 2); static imports keep the `lucide` chunk at ~10.7 kB gz. Icons are a second cue next to the label, never a replacement (extends the 2026-09-28 "colour is never the sole carrier" rule) | Emoji (renders differently per device, clashes with Lucide line icons — rejected by the user); `DynamicIcon` / full `icons` map (pulls ~4k modules); an icon snapshot column on transactions (needs a migration for little gain — deleted categories fall back to the name default) |
| 2026-10-10 | Category picker stays **wrapping chips**, enlarged to 44px with an icon | User's choice over an icon-tile grid; keeps the 2026-08-02 "all options visible, no sideways scrub" layout | 4-column icon tile grid with most-used first |
| 2026-10-10 | Icon sheet edits the **icon only**, not colour | Transactions freeze `category_color` at write time, so recolouring would split one category's history across two colours | Icon + colour editor |
| 2026-10-10 | Goal cards show a **one-line pace** ("On track · ₹X/mo"); **supersedes** 2026-07-04 "No track-status badge on goal cards" | User asked for better Goals; the status already existed but sat only in the detail modal. Text + token colour, never colour alone; one line, not a chip, to keep the compact card quiet | Leave status in the modal only; a coloured chip |
| 2026-10-10 | **New goal** button in the header as well as the row under the list; **amends** 2026-07-04 "New goal CTA below card grid" | Once goals exist, the only create path was the last row of "Not started" | Mobile FAB (clashes with the bottom bar's +) |
| 2026-10-10 | Contributions are dated by their **transaction date** (`created_at` set client-side when backdated); **reverses** the alternative rejected on 2026-09-06 | A backdated Add money landed in today's month on the funding chart, forecast and Summary. Contributions have no date column, so `created_at` carries it; same-day entries keep the DB default `now()` | New `contribution_date` column (migration); leave it |
| 2026-10-10 | Summary headline is **income − spent** ("Net this month") + savings rate; account balance drops to a supporting line | The balance is a stock figure and says nothing about the month. Savings are not subtracted — the savings rate reports them | Keep balance as headline; income − spent − saved |
| 2026-10-10 | "Completed" goals are **derived** (`saved ≥ target`), no status column | No migration; can never disagree with the contributions | `goals.status` / `completed_at` columns |
| 2026-06-14 | No authentication | Faster MVP; personal single-device use case | Supabase Auth, magic links |
| 2026-06-14 | `device_id` in localStorage | Simple anonymous identity without sign-up | Fingerprinting, cookies |
| 2026-06-14 | Permissive RLS for `anon` | App filters by `device_id`; no JWT claims available | RLS policies checking `device_id` header (not native in Supabase REST) |
| 2026-06-14 | Tailwind CSS v3 | Matches requested `tailwind.config.js` + `@tailwind` directives setup | Tailwind v4 CSS-first config |
| 2026-06-14 | JavaScript (not TypeScript) | Explicit user request for JS template | TypeScript Vite template |
| 2026-06-14 | `project-memory/` folder for agent context | Keeps SRS, tests, and history versioned with the repo | External wiki, Cursor rules only |
| 2026-06-14 | Per-goal currency (not global) | Mixed goals may use INR or USD; no FX conversion | Single app-wide currency setting |
| 2026-06-14 | INR default, USD optional | Primary user locale India; USD for international goals | More currencies, locale auto-detect |
| 2026-06-14 | Chip UI for form selects | Mobile-friendly 44px targets; faster tap selection | Dropdowns (previous GoalForm) |
| 2026-06-14 | Color stored as palette id string | Simple CHECK constraint; maps to Tailwind classes in `constants.js` | Hex color picker |
| 2026-06-14 | No starting balance on create | Simpler form; users add money via AddMoneyModal | Initial contribution on goal create |
| 2026-06-14 | Mixed-currency dashboard totals | Separate progress row per currency; no false combined % | Single blended total (misleading) |
| 2026-06-14 | Deploy on Vercel (not Supabase Hosting) | Zero-config Vite support; SPA rewrites; team already on Vercel | Netlify, Cloudflare Pages, static S3 |
| 2026-06-14 | `vercel.json` SPA rewrite | `react-router-dom` client routes need fallback to `index.html` | Hash router (no server config) |
| 2026-06-14 | `.env.example` committed, `.env` gitignored | Contributors know required vars; secrets never in git | Committing `.env` with real keys (rejected during deploy prep) |
| 2026-06-14 | CLI deploy before GitHub connect | Faster first production URL; Git integration deferred | Block deploy until GitHub repo exists |
| 2026-06-14 | Git repo at `savings-tracker/` root | App is self-contained; Vercel root = repo root | Monorepo with parent `Goals App` as root |
| 2026-06-14 | JSON export/import | Manual backup and one-time migration between browsers before auth | Cloud sync only |
| 2026-06-14 | Goal detail on card click | Full details in modal; card stays compact summary | Separate detail route |
| 2026-06-14 | Supabase Auth (email/password) | Goals follow account on any browser; RLS via `auth.uid()` | Continued `device_id`-only scoping |
| 2026-06-14 | `claim_device_data` RPC on sign-in | One-time link of pre-auth `device_id` rows without insecure open UPDATE policies | Force users to re-import only |
| 2026-06-14 | Authenticated-only RLS | Drop permissive anon policies; DB enforces ownership | App-only `device_id` filtering |
| 2026-06-14 | Google OAuth via Supabase | One-click sign-in; same `user_id` sync as email | Custom Google SDK, Firebase Auth |
| 2026-06-14 | `authReady` before goals fetch | Prevents empty dashboard on mobile OAuth when claim/session not settled | Fetch immediately on `user` only |
| 2026-06-14 | Show account email + provider in header | Users can self-diagnose sync issues (Google vs email) | Hidden auth state, support-only debugging |
| 2026-06-14 | Contribution SELECT via goal ownership (optional SQL) | Backfilled goals may have contributions with null `user_id` | Re-run backfill on all contribution rows |
| 2026-06-14 | Bottom navigation (4 tabs) | Mobile-first primary chrome; persistent across authenticated pages | Top nav only, hamburger menu |
| 2026-06-14 | Unified `transactions` table | Single ledger for expense, income, transfer; simpler monthly summary | Separate expenses/income tables |
| 2026-06-14 | `create_transfer()` RPC | Atomic same-currency transfer; avoids partial client writes | Two separate client inserts |
| 2026-06-14 | Computed account balance (RPC) | Consistent balance everywhere; no drift from stored column | Store running balance on account row |
| 2026-06-14 | Spending categories in DB (not constants) | User can add/archive; separate from goal categories | Reuse goal `CATEGORIES` presets |
| 2026-06-14 | Settings hub for sign-out + backup | Cleaner Goals header; all account management in one place | Keep export/sign-out in Goals header |
| 2026-06-14 | Goals and finance ledger separate (Phase 2) | Simpler scope; no double-entry when adding goal contributions | Auto-debit account on contribution |
| 2026-06-14 | Backup v2 with finance payload | Full cross-device restore of accounts + transactions | Goals-only v1 forever |
| 2026-06-14 | Allow negative account balances | Credit cards and overdraft; warn in UI only | Hard block on insufficient funds |
| 2026-06-14 | `AppDataProvider` shared cache (no React Query) | Eliminate tab-switch refetch/skeleton flash; single bootstrap | `@tanstack/react-query` (deferred) |
| 2026-06-14 | Persistent tabs (`hidden` + `inert`) | Preserve scroll/month state; avoid route unmount | Plain `<Outlet />` per route |
| 2026-06-14 | `initialLoading` only on cold auth start | Keep shell mounted during token refresh | Full-page gate on every `SIGNED_IN` |
| 2026-06-14 | Summary merged into Goals tab | One less nav tab; summary visible with goals | Separate `/summary` page |
| 2026-06-14 | Remove all amount/email masking | User request; simpler UI | Per-field `RevealableMoney` toggles |
| 2026-06-14 | Goals amounts always visible | Goal targets are not sensitive bank data | Mask goals like balances |
| 2026-06-14 | Category prune once at bootstrap (background) | Settings categories were slow (prune + double fetch every refresh) | Prune on every `ensureCategories()` |
| 2026-06-14 | Summary group by `categoryDedupeKey` | Fix split/uncategorized buckets when duplicate category rows | Group by raw `category_id` only |
| 2026-06-14 | Prefer `tx.category` embed in summary | Correct name/color even when ID not in deduped list | Lookup categories map only |
| 2026-06-14 | Horizontal bar chart for spending breakdown | User request; clearer than donut showing only top % | Pie/donut + list |
| 2026-06-14 | Rupee glyph for PWA + Activity nav | Consistent brand icon across install and nav | Vite default favicon / lucide stroke |
| 2026-06-14 | FAB `z-[60]` + `isTabActive` gate | Mobile taps blocked by install banner and inactive tabs | `z-40` FAB under bottom nav |
| 2026-06-14 | Refresh accounts after transaction mutations | Balances in summary stayed stale until reload | Re-fetch only transactions |
| 2026-06-14 | `ModalShell` for all modals | Consistent overlay, scroll lock, escape; one place to fix mobile bleed | Per-modal `fixed inset-0` duplicates |
| 2026-06-14 | Body `position: fixed` scroll lock (not `overflow: hidden` only) | iOS Safari still scrolls background with overflow-only lock | `overflow: hidden` on body alone |
| 2026-06-14 | Ref-counted scroll lock | Nested modals (e.g. goal detail → add money) must not unlock early | Single boolean lock per modal |
| 2026-06-14 | `touchmove` prevent outside `[data-modal-panel]` | Taps on modal CTAs propagated scroll to page behind | Rely on `overscroll-behavior` only |
| 2026-06-14 | Modal panel `overflow-hidden`; scroll in inner region | Keeps header/footer fixed; scroll bleed isolated to `.modal-scroll` | Whole modal panel scrollable |
| 2026-06-14 | Lucide `IndianRupee` for in-app + PWA icon | Custom filled glyph unreadable at small sizes; matches `$` stroke style | Custom `rupeeMark.jsx` filled paths |
| 2026-06-14 | Bottom nav hide during add goal/transaction | More modal space; less accidental nav taps | Keep nav visible under modals |
| 2026-06-14 | Net = balances + income − expenses | User wants summary Net to reflect total position, not monthly flow only | Net as income − expenses only |
| 2026-06-14 | Savings categories excluded from spending | Money moved to savings shouldn't inflate "Expenses" | Count all expenses in breakdown |
| 2026-06-14 | Income transaction optional goal link | Record ledger + goal progress in one step; goals/ledger still separate rows | Auto-link transaction FK to contribution |
| 2026-06-14 | PWA route fallback in `PersistentTabs` | Layout `<Navigate>` without `<Outlet />` never ran; `/` showed empty tabs | Rely on nested index redirect only |
| 2026-06-14 | `AppShell` on `/*` with top-level redirects | Single shell instance; explicit `/` → `/goals` redirect that actually mounts | Nested layout routes without Outlet |
| 2026-06-14 | Net = account balances only | User wants Net to show total position (balances), not monthly cash-flow | Net as `balances + income − expenses` (session 21; superseded) |
| 2026-06-14 | One-time ₹15k INR Net offset per user | Adjust opening position once without editing account rows; device-local flag | Permanent account adjustment or global offset |
| 2026-06-14 | Apply Net offset only after real data loads | Avoid marking offset applied during empty bootstrap / loading flash | Apply on first mount unconditionally |
| 2026-06-14 | Savings = savings categories + goal contributions | Monthly savings metric should include money moved to goals, not only tagged expenses | Expenses-only or income−expenses savings rate |
| 2026-06-14 | Expense tx optional goal link (same as income) | Record spending + goal progress in one step; ledger and goals stay separate | Income-only goal picker |
| 2026-06-14 | Net offset on user profile | Sync adjustment across web + PWA (same account) | Device-only `localStorage` (superseded — offset removed session 29) |
| 2026-06-14 | Split Savings vs Goals in summary | User wants goals visible separately from category savings | Single combined Savings column |
| 2026-06-14 | Total balance = sum of account balances | Must match Settings balances; ledger already includes expenses | `balances − monthly expenses` (double-counted) |
| 2026-06-14 | Remove one-time ₹15k Net offset | User request; no exclusions from total balance | Profile/localStorage adjustment |
| 2026-06-14 | Hide savings rate in summary UI | User request; simplify summary row | Show computed rate in grid |
| 2026-06-16 | Category budgets on `categories.monthly_budget` | Mirrors `is_savings`; budget naturally belongs to the category row | Separate `budgets` table keyed by month |
| 2026-06-16 | Budget per category, not per month row | Simple recurring monthly cap; no per-month storage | Month-specific budget rows (rollover) |
| 2026-06-16 | Budgets edited in dedicated Settings section | Keeps Categories add-form simple; clean list of caps | Inline budget field on each category chip |
| 2026-06-16 | Budget compared within currency group as plain number | Most users single-currency (INR); avoids FX complexity | Per-currency budget columns |
| 2026-06-16 | Summary shows default currency only | User does not need separate USD (or multi-currency) summary blocks | Show all currencies from tx/accounts/goals |
| 2026-06-16 | Optimistic goal cache on mutation | Save should succeed in UI even if background refresh fails | Always block on refresh failure |
| 2026-06-16 | Two-query goals+contributions load | Avoids fragile PostgREST nested embed with strict contribution RLS | Single `contributions(*)` embed |
| 2026-06-16 | lg breakpoint for desktop shell | Sidebar + multi-column at 1024px; mobile PWA unchanged below | Bottom nav on all sizes |
| 2026-06-16 | FABs mobile-only | Desktop primary actions in page header | FAB on all viewports |
| 2026-06-16 | Tx cache stale-while-revalidate | Invalidate marks `stale`; keep data visible during refetch | Delete cache keys on mutation |
| 2026-06-16 | `clearAll` on sign-out only | Brief `authReady` dip must not wipe in-memory cache | Clear when `!enabled` |
| 2026-06-16 | Silent same-user auth events | `TOKEN_REFRESHED` / repeat `SIGNED_IN` should not re-bootstrap | Reset `authReady` on every `SIGNED_IN` |
| 2026-06-16 | Hooks show data while user signed in | Read path uses `user`; fetch gated on `authReady` | Zero arrays when `!enabled` |
| 2026-06-23 | Net worth reconstructed from ledger | No snapshot table; `current − Σ(income−expense after month end)` per currency | Monthly balance snapshots table |
| 2026-06-23 | Finance insights on Activity tab | User chose Activity over new Insights tab; reuses history fetch | Separate `/insights` route |
| 2026-06-23 | Activity filters client-side | Month already cached; avoids extra Supabase queries per filter combo | Server-side filter params |
| 2026-06-23 | Goal forecast from 3-month pace | Simple avg of recent contributions; no ML | Time-weighted regression |
| 2026-06-23 | Hand-built SVG line chart | No new chart dependency; matches existing bar chart approach | recharts / chart.js |
| 2026-06-23 | Goals bars sorted ascending by % | Lowest completion on top — surfaces goals needing attention | Descending (completed first) |
| 2026-06-23 | Per-goal bars replace aggregate pie | Sidebar shows each goal at a glance; pie duplicated summary | Keep pie + monthly goals list |
| 2026-06-23 | Goals bars at top of SummarySection | Goals are primary mental model for this app | Bars below financial stats |
| 2026-06-23 | Optimistic tx cache merge on create | New transactions visible immediately without waiting for refetch | Invalidate-only + background refetch |
| 2026-06-23 | Invalidate tx cache by transaction date period | Custom month-start day can put tx outside viewed month bucket | Invalidate viewed month only |
| 2026-06-23 | Clear mismatched filters after add | Type/account filters hid successfully created transactions | Leave filters unchanged |
| 2026-06-23 | Remove Activity overview (net worth + insights) | Full-ledger fetch slow, buggy UI, stuck skeletons | Keep month-scoped Activity only |
| 2026-06-23 | `DROP FUNCTION` before RPC return-type change | Postgres `42P13` blocks `CREATE OR REPLACE` when `RETURNS TABLE` columns change | Alter function in place |
| 2026-06-23 | No auto-seed categories | User owns category tree from scratch; optional starter pack button | Seed defaults on first login |
| 2026-06-23 | Recurring post on app bootstrap | No Supabase cron/edge function; `processDueRecurring()` when `AppDataProvider` loads | pg_cron or Vercel cron |
| 2026-06-23 | Settings sub-routes for categories/recurring | `/settings/categories`, `/settings/recurring`; budgets stay on main settings | Inline managers on settings page |
| 2026-06-23 | Bank slug enum on accounts | `icici` / `sbi` / `hdfc` / `axis` / `other` + stylized SVG icons | Fetch logos from CDN |
| 2026-06-23 | Goals detail in modal only | Compact progress-bar list saves space; full actions in `GoalDetailModal` | Inline `GoalCard` grid on Dashboard |
| 2026-06-23 | Goals bars in main column (not summary sidebar) | Single goals list; summary sidebar for monthly stats only | Duplicate bars in `SummarySection` + Dashboard |
| 2026-06-23 | Client-side Activity pagination | Month already loaded; slice filtered list — no extra API calls | Server-side page/limit params |
| 2026-06-23 | Horizontal category chip groups | Parent + subs on one wrap row; less vertical scroll | Indented vertical tree list |
| 2026-06-23 | Daily recurring via `addDays` | Same interval_count pattern as weekly/monthly | Separate cron per day |
| 2026-06-23 | Charts on dedicated Summary tab | Full-width chart + stats without crowding goals/activity | Charts embedded on Home tab |
| 2026-06-23 | Merge goals + activity into Home | One tab for daily workflow; fewer nav switches | Separate Goals and Activity tabs |
| 2026-06-23 | Keep `/goals` route for Home | Avoid breaking bookmarks; `/transactions` redirects | Rename route to `/home` |
| 2026-06-23 | Pie chart for spending breakdown | User request; proportional share clearer than vertical bars | Keep vertical bars; add recharts |
| 2026-06-23 | Hand-built SVG pie (no dependency) | Matches prior chart approach; zero bundle cost | recharts / chart.js |
| 2026-06-23 | Chart prefs in localStorage | Device-local UI prefs; no migration or profile column | Save in `user_profiles` JSON |
| 2026-06-23 | Chart settings popover (not modal) | Quick toggles; stays in chart context | Full Settings page section |
| 2026-06-23 | Tooltip at slice midpoint | Stable position; readable without following cursor | Cursor-following tooltip |
| 2026-06-23 | Drag handle + slider for chart size | Direct manipulation on chart; slider for precision | Fixed Tailwind size classes only |
| 2026-06-23 | Chart always center aligned | User request; consistent Summary layout | Left-aligned on desktop (session 53) |
| 2026-06-23 | Remove Income by category list | Reduce Summary clutter; Income total stays in stat grid | Keep income breakdown card |
| 2026-07-04 | Shared `normalizeRecurringSchedule()` for recurring CRUD | Ensures `day_of_month` cleared for daily/weekly/yearly; consistent `next_run_date` on create and schedule edits | Duplicate logic in form vs lib; update-only patch without recalc |
| 2026-07-04 | Idempotent frequency CHECK via SQL `DO` block | `CREATE TABLE IF NOT EXISTS` leaves old CHECK on existing DBs; dynamic drop finds any frequency constraint by name | Manual constraint rename hunt; app-only workaround |
| 2026-07-04 | Phase 2 finance as single git commit on `master` | One reviewable bundle before GitHub remote; 114 files auth + ledger + UI | Multiple partial commits without remote |
| 2026-07-04 | Restore separate Goals and Activity tabs | User request; merged Home tab crowded daily workflow | Keep merged Home tab (session 56) |
| 2026-07-04 | Show all goals on Goals tab (no currency filter) | USD goals hidden when INR goals exist and default currency is INR | Filter goals by `profile.default_currency` in progress list |
| 2026-07-04 | Snapshot category label on transactions | Category delete/rename must not alter past transaction display | Live join only; `ON DELETE SET NULL` without snapshot |
| 2026-07-04 | Shared grid for Activity table header + rows | Column headers must align with cell values on desktop | Mismatched `grid-cols` on header vs row; account duplicated in description column |
| 2026-07-04 | Icon buttons for tx edit/delete | Consistent with GoalCard/GoalDetailModal; compact actions column | Text "Edit"/"Delete" links |
| 2026-07-04 | Pagination bar bottom-only on Activity | Less clutter; user scans filters → list → page controls | Top + bottom duplicate pagination bars |
| 2026-07-04 | GoalCard grid on Goals tab | User request; card actions visible at a glance; up to 6 cols on xl | `GoalsProgressBars` list (session 48–64) |
| 2026-07-04 | Days left only on goal cards | Save space; full date in detail modal | End date + days row on card |
| 2026-07-04 | No track-status badge on goal cards **(superseded 2026-10-10 — one-line pace on cards)** | Reduce noise on compact cards | On track / slightly behind chips on `GoalCard` |
| 2026-07-04 | New goal CTA below card grid **(amended 2026-10-10 — header button added too)** | Natural add flow after scanning goals | Header button + mobile FAB |
| 2026-07-04 | Summary first in nav + default route | Summary as home dashboard | Goals first; `/` → `/goals` |
| 2026-07-04 | Activity full-width table | More room for Description / Account columns | Sidebar filter column (25% width) |
| 2026-07-04 | Activity type chips only | Simpler filter UX | Search + account + amount range filters |
| 2026-07-04 | Rupee icon for Activity nav | Consistent with INR-first app branding | Lucide `Receipt` icon |
| 2026-07-04 | Flat wrap row for tx category chips | Saves vertical space in add-tx modal | Grouped vertical category sections |
| 2026-07-04 | Remove Budgets from Settings UI | Settings declutter; budgets rarely edited | In-app `BudgetManager` on Settings page |
| 2026-07-04 | Settings single-column layout | Clear vertical scan | 2-col grid on lg+ |
| 2026-07-04 | Summary Overall / Monthly tabs | User request; default Overall for lifetime view; Monthly for month picker + budgets | Single monthly-only Summary page |
| 2026-07-04 | All-time tx cache key separate from month keys | Summary Overall needs full history without polluting month caches | Fetch all months individually; no cache |
| 2026-07-04 | Hide budget lines on Overall chart | Monthly budgets meaningless for all-time totals | Show budget targets on Overall chart |
| 2026-07-04 | Category heatmap instead of pie chart | User request; easier to compare categories at a glance; full-width tiles | Pie/donut SVG (sessions 57–61) |
| 2026-07-04 | Drop chart resize + pie/donut prefs | Heatmap is responsive; style/size prefs obsolete | Keep pie settings in gear menu |
| 2026-07-04 | Heatmap tile opens read-only tx modal | Drill-down without leaving Summary; 10/page pagination | Navigate to Activity tab with category filter |
| 2026-07-04 | Remove category list under heatmap | Tiles are self-labeling; less duplicate UI | Toggle list via chart settings (v0.24) |
| 2026-07-05 | Retry tx writes without snapshot columns | Activity must work before migration applied; snapshot still preferred when columns exist | Hard-require `add_transaction_category_snapshot.sql` |
| 2026-07-05 | Tx cache `loaded` flag | Distinguish “fetched empty month” from “not fetched yet” | Use `data.length > 0` as fetch guard |
| 2026-07-06 | Goal-tagged tx excluded from category Savings | Avoid double count when savings category + goal chip on same expense | Count in both Savings and Goals |
| 2026-07-06 | Green Activity row for savings + goal txs | Visual distinction for savings-related ledger entries | No row styling |
| 2026-07-06 | Delete linked contributions before tx row | `ON DELETE SET NULL` on `source_transaction_id` leaves orphan contributions | Rely on DB cascade only |
| 2026-07-28 | Manual Vite chunks + lazy non-default routes | Cuts initial bundle without risking the first paint of the landing tab | Single bundle; lazy-load every route including the default |
| 2026-07-28 | Default tab and its above-the-fold chart stay eager | Lazy-loading `SummaryPage` / `CategoryBreakdownChart` flashed a `Suspense` fallback on cold start (session 76 regression) | Lazy everything and accept the fallback flash |
| 2026-07-28 | Skeleton until `dataReady`, never an empty state | An empty summary reads as "no data" rather than "still loading" | Render zeros while loading |
| 2026-07-28 | Fetch transactions on mount, not on tab-active | `isTabActive` gating left the first "All" slot empty until a chip toggle remounted the query | Keep the `isTabActive` gate and prefetch separately |
| 2026-07-28 | De-dup in-flight tx requests via `txInflightRef` | Mount-time fetching makes duplicate concurrent loads likely | Allow duplicate requests; rely on cache writes being idempotent |
| 2026-07-28 | Save button in the modal header | Reachable without scrolling a long add-transaction form on mobile | Sticky footer CTA; bottom-of-form button |
| 2026-07-28 | Horizontal scrolling category chip rows | Vertical stacks pushed the form fields below the fold | Wrapped flex rows (v0.22 flat wrap) |
| 2026-08-01 | Optional migrations must degrade, never block | `add_goal_category_link.sql` is cosmetic — goal linking only needs `transactions.goal_id`, which is already applied | Hard-fail with a migration hint (previous behaviour) |
| 2026-08-01 | Explicit goal picker instead of goal-linked categories | Discoverable, and independent of a migration that may never be applied; category-implied goals still work as a fallback | Keep goal selection implicit in the category picker |
| 2026-08-01 | Goal picker only on create, read-only note on edit | The submit path only creates contributions for new transactions; editing a goal link would need contribution reconciliation | Allow re-targeting the goal on edit |
| 2026-08-01 | Verify schema via PostgREST before blaming code | A `42703` on `?select=<column>&limit=1` proves a column is absent regardless of RLS; turns "run the migration" guesses into facts | Trust the app's error message; ask the user to check Supabase |
| 2026-08-02 | Always merge + invalidate month and overall after tx create | Optimistic merge alone misses unloaded Activity slots; overall keys were previously unparseable | Invalidate only the calendar month with `monthStartDay=1` |
| 2026-08-02 | Snapshot goal name onto add-money transactions | Activity must show a recognizable label when `category_id` is null | Leave title as "Transfer" for uncategorized expenses |
| 2026-08-02 | Narrow `isMissingGoalLinkColumnError` to schema misses | FK errors mentioning `goal_id` were incorrectly retried without `goal_id` | Match any message containing `goal_id` |
| 2026-08-02 | Two-step add transaction (keypad → details) | Amount is always entered first; on-screen keypad avoids double mobile keyboards | Single long scrolling form with native number input |
| 2026-08-02 | Wrapping category/goal chips (no horizontal scroll) | User request; all options visible without sideways scrubbing | Horizontal scroll rows (session 77) |
| 2026-08-02 | Explicit goal only on submit (no category auto-link) | "No goal by default" must not silently apply a savings category's goal | Category-implied goal fallback (session 78) |
| 2026-08-02 | Recurring checkbox with frequency chips on add-tx | Creates ledger row + rule in one journey; default monthly | Open full Recurring form after save; monthly-only with no chooser |

### Superseded (historical — do not delete rows)

| Date | Decision | Superseded by |
|------|----------|---------------|
| 2026-06-14 | No authentication | Supabase Auth (session 7) |
| 2026-06-14 | `device_id` as primary scope | `user_id` + optional claim (session 7) |
| 2026-06-14 | Permissive RLS for `anon` | Authenticated RLS policies in `add_auth.sql` |
| 2026-06-14 | Bottom navigation (4 tabs) | 3 tabs; Summary merged into Goals (session 13) |
| 2026-06-14 | Per-field `RevealableMoney` masking | All masking removed (session 14) |
| 2026-06-14 | Net = balances + income − expenses | Net = balances only (session 24) |
| 2026-06-14 | One-time ₹15k INR Net offset | Removed entirely (session 29) |
| 2026-06-14 | Net = balances − monthly expenses | Total balance = balances only (session 30) |
| 2026-06-14 | Savings rate in summary grid | Hidden from UI (session 31) |
| 2026-06-14 | "Goals this month" per-goal dollar list | Lifetime % bars in sidebar (session 44) |
| 2026-06-14 | Aggregate ProgressPieChart on Dashboard | Per-goal `GoalsProgressBars` in summary (session 44) |
| 2026-06-23 | Net worth tracker on Activity | Removed session 46 — unbounded history fetch |
| 2026-06-23 | Month-over-month insights on Activity | Removed session 46 — same overview block |
| 2026-06-23 | Recurring transactions deferred | Implemented session 47 — F-97 |
| 2026-06-23 | Finance insights on Activity tab | Overview removed session 46; forecasting remains on goal cards only |
| 2026-06-23 | Goals bars in SummarySection sidebar | Moved to Dashboard main column session 48 — F-99 |
| 2026-06-23 | Inline GoalCard grid on Dashboard | Replaced by clickable `GoalsProgressBars` + modal session 48; **restored** `GoalCard` compact grid session 65 — F-117 |
| 2026-06-23 | Separate Goals and Activity tabs | Merged into Home tab session 56 — F-104 |
| 2026-07-04 | Merged Home tab (goals + activity) | Separate Goals + Activity tabs restored session 63 — F-112 |
| 2026-07-04 | Goals tab uses `GoalsProgressBars` | `GoalCard` compact grid session 65 — F-117 |
| 2026-07-04 | Settings Budgets section | Removed from Settings UI session 65 — F-126; DB/chart budgets kept |
| 2026-07-04 | Default route `/goals` | `/summary` session 65 — F-120 |
| 2026-07-04 | Activity nav `Receipt` icon | `RupeeIcon` session 65 — F-123 |
| 2026-07-04 | Summary monthly-only view | Overall + Monthly tabs session 66 — F-127 |
| 2026-07-04 | Category pie/donut chart | Heatmap tiles session 67 — F-129 |
| 2026-07-04 | Resizable chart (`prefs.size`) | Removed session 67 with heatmap — F-110 superseded |
| 2026-07-04 | Category list under heatmap | Removed session 68 — heatmap-only chart |
| 2026-06-23 | Charts on Goals/Home page | Moved to Summary tab session 56 — F-105 |
| 2026-06-23 | Summary tab redirected to Goals (v0.12) | Restored as charts page session 56 |
| 2026-06-23 | Vertical bar chart for category breakdown | Pie chart session 57 — F-107 |
| 2026-06-23 | Category chart `compact` sidebar mode | Chart Summary-only; prop removed session 57 |
| 2026-06-23 | Native SVG `<title>` only for chart hover | Rich HTML tooltip session 60 — F-109 |
| 2026-06-23 | Fixed responsive Tailwind chart sizes | User-resizable `prefs.size` session 61 — F-110 |
| 2026-06-23 | Income by category list on Summary | Removed session 61 — F-111; stat grid Income column kept |
| 2026-07-04 | Flat wrap row for tx category chips | Horizontal scrolling rows per group session 77 — F-137 |
| 2026-07-28 | Lazy-load `SummaryPage` + `CategoryBreakdownChart` | Reverted to eager session 76 — blank first paint |
| 2026-07-28 | `content-visibility: auto` on `.tx-day-group` | Removed session 76 — suppressed the initial ledger paint |
| 2026-07-28 | Gate `useTransactions` on `isTabActive` | Fetch whenever mounted session 76 — F-136 |
| 2026-07-06 | Goal linking only via goal-linked savings categories | Explicit goal picker session 78 — F-139; category-implied goals kept as fallback |
| 2026-07-06 | Hard-fail add-money when goal category missing | Null category tolerated session 78 — F-138 |
| 2026-07-28 | Horizontal scrolling category chip rows in add-tx | Wrapping chips in two-step details session 80 — F-141 |
| 2026-08-01 | Category-implied goal fallback on submit | Explicit `goal_id` only session 80 — F-141 |
| 2026-08-01 | Single-screen add transaction with header Save | Two-step keypad journey session 80 — F-141 |

## Template

```markdown
| YYYY-MM-DD | What we decided | Why | What we didn't pick |
```
| 2026-09-05 | Adopt the paper-and-ink system from the Claude Design canvas | Cards were reading as empty because a card is the wrong container for six numbers; cream/ink with hairlines and one indigo accent gives spend and goals real weight | Keep the slate-on-white Tailwind defaults; a full custom design system |
| 2026-09-05 | DM Mono for every number | Ledger and goal columns only align with tabular figures | Proportional numerals in the body font |
| 2026-09-05 | Mobile nav moves from bottom tabs to a top segmented control | Artboard 1e; frees the bottom edge and groups nav with the page title | Keep `BottomNav`; a hamburger drawer |
| 2026-09-05 | Per-goal colour becomes a 3px top edge, not a left stripe | Reads as a quiet label rather than a shouting stripe while keeping goal identity | Drop per-goal colour entirely; keep `border-l-4` |
| 2026-09-05 | Summary shows Spent / In / To goals only | Artboard 1e carries three values; the five-up grid was the hierarchy problem being fixed | Keep all five including `categorySavings` — can be restored as a fourth item if missed |
| 2026-09-05 | Ship mobile (1e/1f) only; defer the desktop direction | 1a/1b and 1c/1d are alternatives for the same screens, so building both is wasted work; mobile had no such fork | Pick a desktop direction unilaterally; build both and choose later |
| 2026-09-06 | Summary **Savings** is now the combined figure (`categorySavings` + `goalSavings`), superseding F-73's "category savings only" | User asked for one savings total with no overlapping double count. `savings` is already a clean sum of disjoint parts — a goal-linked savings expense is counted once, via goals only (`countsAsCategorySavings`, F-133) | Keep `categorySavings` only with "To goals" beside it (F-73's shape); show both combined and goals as peer cells (would render the same rupees twice with nothing marking containment) |
| 2026-09-06 | "To goals" cell replaced rather than a 4th cell added | `savings` contains `goalSavings`; as peers they double-display. The goal figure survives as a labelled subtotal in the breakdown, where containment is explicit. Also keeps the artboard's 3-cell row and avoids 4 full-precision INR amounts on a 375px viewport | Add a 4th cell; move to a 2x2 grid |
| 2026-09-06 | New `SavingsBreakdownList` rather than reusing `CategoryBreakdownChart` | The heatmap's drill-down (`getTransactionExpenseCategoryKey`) returns null for savings buckets, so every savings tile would open an empty modal; its tile-area encoding conveys nothing for 2-4 rows; and it is still pre-redesign slate/brand styling | Extend the heatmap with prop-driven copy and a savings-aware key function |
| 2026-09-06 | Known edge left unmasked: a savings expense dated in-month whose goal contribution's `created_at` falls outside the range is excluded from both `categorySavings` (goal-linked) and `goalSavings` (out of range) — it vanishes in Monthly, returns in Overall | Pre-existing upstream; surfacing per-category sums makes it marginally more visible. A UI fallback re-sum would mask it and risk reintroducing the F-133 double count | Add a fallback re-sum in the component; date-filter contributions by transaction date instead of `created_at` |

| 2026-09-07 | **(Header layout superseded 2026-10-12 — merged one-row bar; the five tabs remain.)** A fifth tab **Worth**, superseding the 2026-06-14 "Bottom navigation (4 tabs)" and session 81's four-pill segmented control | Net worth is a top-level view checked often; burying it under Settings would hide a screen the user opens deliberately. Segmented pill text drops `text-xs` → `text-[11px]` so five fit at 375px | A collapsible block inside Summary (would lengthen the default tab); a nested `/settings/net-worth` route |
| 2026-09-07 | One `holdings` table with a `holding_group` CHECK, not separate assets/liabilities tables | Assets and liabilities differ only in sign and grouping; one table keeps aggregation a single pass, the add/edit form one component, and archiving/sorting uniform | Two tables mirroring the spreadsheet's sheets; a generic key-value store |
| 2026-09-07 | Liquid assets and short-term liabilities are read **live** from `accounts`, never copied into `holdings` | The ledger already maintains those balances via `get_account_balances()`; duplicating them would drift the moment a transaction lands. `linked_account_id` on a holding makes it skip the manual pass, so a linked item is counted once | Fully manual entry mirroring the spreadsheet (goes stale); auto-syncing account balances into holding rows (drift + write amplification) |
| 2026-09-07 | Net worth history comes from `net_worth_snapshots` (capped 24 rows), written client-side once per period on Worth-tab activation | This is the direct fix for F-87, removed in session 46 for reconstructing history by walking the entire ledger backwards. Snapshot reads are O(months) and survive later edits to holdings | Replaying the ledger (the removed F-87 approach); a scheduled server job (no backend beyond Supabase); storing history on each holding |
| 2026-09-07 | `contribution_plans` is a new table rather than reusing `categories.monthly_budget` | Budgets are spending **ceilings** consumed by the Summary expense heatmap (`monthlySummary.js:69-74`); contribution plans are savings **floors**. Overloading the column would corrupt budget maths | Reuse `monthly_budget` with an `is_savings` filter; derive the plan from `recurring_transactions` |
| 2026-09-07 | Net worth data is **not** added to the `AppDataContext` bootstrap `Promise.all` | That bootstrap already fires five requests before first paint and sessions 75-76 were spent recovering that time (F-135/F-136). `useNetWorth` fetches on first Worth-tab activation; the Summary card calls it with `enabled: false` and renders from cache only, gated on `loaded` so it never shows an accounts-only figure as if it were net worth | Add a sixth bootstrap fetch; fetch eagerly on idle like the chunk prefetch (still competes with first paint) |
| 2026-09-07 | The target lives on `user_profiles` as two nullable columns, not its own table | There is exactly one target per user, and `getProfile()` already does `select('*')` so the columns flow through with no query change | A `net_worth_targets` table; multiple concurrent targets |
| 2026-09-20 | Bottom bar returns for three high-traffic destinations plus Add, **partially reversing** the 2026-09-05 "mobile nav moves to a top segmented control" decision | User asked for navigation at the bottom. The reversal is partial and deliberate: `SegmentedTabs` keeps full navigation to all five screens at the top, and the bottom bar is a quick-access strip (Month / Worth / + / Ledger), so the bottom edge is re-occupied by choice rather than necessity | Replace the top control outright (loses one-tap access to Goals and More); a four-destination bar (would centre the +, but the user chose three); actions-only bar with no destinations |
| 2026-09-20 | The centre **+** replaces the Ledger FAB rather than sitting alongside it | The FAB rendered at `z-[60]`, *above* the `z-50` modal overlay, and was not gated on `formOpen`, so it floated over the open transaction sheet. It also caused the 2026-06-14 "FAB not tappable under the install banner" incident. One Add affordance, correctly stacked, removes both | Keep the FAB and add the + as well (two Add buttons); keep the FAB and omit + from the bar |
| 2026-09-20 | The + opens the form by navigating to `/transactions?new=1`, and `TransactionsPage` **derives** openness from the param rather than syncing it in an effect | The bar lives in `AppShell`, outside the page that owns the form, so it needs a cross-tab channel. `?month=` already drives state in this file, so the URL was the established seam. Deriving (`formOpen \|\| addFromUrl`) instead of calling `openAddForm()` in an effect avoids a cascading render and the `react-hooks/set-state-in-effect` error | An `openAddTransaction` callback on `ShellChromeContext` (more plumbing, more coupling); an effect syncing the param into state (lint error, extra render) |
| 2026-09-20 | Adopt the "Goal Tracker Mobile" redesign **partially** — visual language and screen content, but **not** its navigation | Every artboard drops the bottom bar, moves ＋ to the header, and uses 4 top tabs (Overview · Insights · Goals · Ledger) with Worth as a sub-screen. That would revert F-150, shipped the day before at the user's explicit request. Asked rather than assumed; the user chose to keep the bar | Follow the artboards exactly (reverts the bottom bar and reopens the FAB question); keep the bar but adopt the design's 4-tab set (Worth would stop being a route) |
| 2026-09-20 | Insights (1b) and Suggestions (1a) deferred | Insights needs income-vs-spend over 1M/3M/6M/1Y and "Sep vs Aug by category" — multi-month history, i.e. the unbounded-ledger shape that got F-87 removed in session 46. It wants monthly aggregate snapshots, not a wider transaction fetch. Suggestions binds `s.tag/title/body/action` with no data source or rules — a recommendation engine, not a layout | Build both now (large, and Suggestions has undefined behaviour); fake Suggestions with static copy (ships a screen that cannot update) |
| 2026-09-20 | Overview deltas use a **second month-scoped** query, gated on the visible month having painted | The badges need last month's totals and there is no aggregate to read them from. One extra bounded, indexed month query is acceptable where an all-time fetch is not. Gating on `!initialLoading` keeps it off the first-paint path that F-135/F-136 were spent recovering | Widen the existing fetch to two months (couples the headline to data it does not need); store monthly aggregates (right answer for Insights later, overkill for three badges); drop the badges |
| 2026-09-20 | Goals / goal-detail / ledger aggregates are all computed **per currency** from data already in the cache | Consistent with the 2026-06-14 no-FX decision: the artboard's "3 funded" counts a USD goal that must not enter an INR percentage. And none of the three screens may widen a query — the ledger chart and the funding chart both read what is already loaded | Blend currencies for a single headline number (misleading); fetch wider history for richer charts (the F-87 failure) |
| 2026-09-20 | Log sheet (1f) **not** rebuilt as a single-step sheet | The artboard contradicts F-141 (two-step keypad → details, session 80). The ship skill requires raising a logged-decision conflict rather than reversing it quietly. The existing form already covers every capability the artboard shows, including "To goal" via the F-139 goal picker | Rebuild as one sheet (reverses F-141); take only the additive parts — Today/Yesterday shortcuts, account balance hint, recurring affordance |
| 2026-09-20 | Settings Appearance (dark mode) treated as its own feature, not part of this redesign | Adding Light/Dark/Auto means a full dark palette in `tailwind.config.js` and auditing every screen's paper/ink tokens. Shipping a toggle without that is worse than no toggle. Likewise a "Daily suggestions" switch would gate a feature that is deferred | Build dark mode inside the redesign pass (large, and would go unverified); ship a non-functional toggle (dead UI) |
| 2026-09-20 | Dark mode by **inverting the neutral ramp via CSS variables**, not by migrating ~619 utilities | The app is mid-migration from legacy slate/brand to paper-and-ink and stalled ~29% in. Defining the neutrals as custom properties and inverting them under `.dark` makes the ~394 un-migrated `slate` utilities adapt with no call-site edits; the alternative was a week of rewrites across 33 files | Rewrite every utility to design tokens (correct end state, very large); ship a toggle with only the shell themed (most screens visibly broken); skip dark mode |
| 2026-09-20 | Colour variables store **RGB channel triples**, not hex, and the config wraps them in `rgb(var(--x) / <alpha-value>)` | The first attempt stored hex and broke the build: Tailwind cannot compute an opacity modifier from `var(--brand-500)`, so `focus:ring-brand-500/20` failed to compile. 18 alpha modifiers exist across `brand`/`surface`/`accent`/`slate`/`negative`; the channel form preserves all of them | Store hex and drop the opacity modifiers (18 call sites, loses translucency); define separate `--x-alpha` variables per usage (unmaintainable) |
| 2026-09-20 | Tailwind's `white` deliberately **left un-themed**; the 27 `bg-white` surfaces rewritten to a new `surface` token instead | Theming `white` would have fixed all 27 surfaces and simultaneously broken all 35 `text-white` labels, which sit on accent buttons and must stay white. A bounded 27-occurrence rename was the cheaper and safer half of the trade | Theme `white` and add a `text-on-accent` escape hatch (35 call sites, and every future `text-white` is a latent bug) |
| 2026-09-20 | The ink alpha tiers derive from **one `--ink` triple** rather than five independent colours | Inverting a single channel triple carries `ink-muted/soft/faint/rule/hairline` with it automatically, so light and dark cannot drift apart. Costs a little per-tier control in dark | Five separate variables per theme (ten values to keep in sync) |
| 2026-09-28 | Category colour **hexes** retuned; the **ids** deliberately unchanged | The palette failed the colourblind check measurably: violet↔indigo ΔE 6.3 for NORMAL vision (floor 15) and 0.8 for protan — near-identical for everyone — and emerald↔rose 5.6 deutan. Keeping the ids means `accounts.color`'s CHECK constraint and every stored row are untouched, honouring the 2026-06-14 "colour stored as palette id" decision | Change the ids to semantic names (a migration plus a data backfill for zero visual gain); leave the palette failing |
| 2026-09-28 | Colour is **never** the sole carrier of category identity; every chart is directly labelled | An exhaustive search of every six- and five-colour subset of the reference palette found **zero** that pass all-pairs CVD on a dark surface. Six freely-assignable colours simply cannot all be mutually distinguishable there, so labels are load-bearing, not decoration | Cut the palette to 3–4 colours (reduces user choice and needs a DB migration); ship colour-only identity and accept that some pairs are indistinguishable |
| 2026-09-28 | The new heatmap uses a **sequential single-hue ramp**, not the categorical palette | Colour has one job per chart. The old tiles encoded identity (hue) and magnitude (alpha) in the same channel, which is why they never read as a heatmap. Making the ramp sequential also sidesteps the palette problem entirely — cell colour means "how much", and the row label means "what" | Keep per-category hue with alpha for magnitude (conflates two jobs, and inherits the CVD failure) |
| 2026-09-28 | Dark mode gets its **own** ramp and palette steps, not an inversion | A flipped light ramp puts the darkest cell on the darkest ground, so "most spend" becomes least visible. The dark ramp runs dark→light so "more" stays the more prominent end | Invert the light values programmatically (cheaper, reads backwards) |
| 2026-12-23 | Money section removed from the code, **money tables and data kept** | User asked to remove every money feature; keeping the rows makes it reversible (git history restores the screens with the data intact) and dropping tables is irreversible | A SQL file that drops the finance tables (offered, user declined) |
| 2026-12-23 | App renamed **Health Tracker**, bottom bar **Health · + · More**, opens on Health Today | Health is all that is left; the + keeps Log weight / Add a workout by hand | Keep "Savings Tracker"; no bottom bar with Settings behind a header icon |
| 2026-12-23 | Theme storage key `savings-lite-display-preferences` **not renamed** | The pre-paint script and every installed copy read it; a rename resets everyone's theme for a cosmetic gain | Rename with a migration step |
