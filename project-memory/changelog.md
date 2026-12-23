# Changelog

**Last updated:** 2026-12-23 (v0.50)

## 2026-12-23 (session 100 — money removed; the app is Health Tracker)

User asked to remove "all expense related features anything money related".
Choices (AskUserQuestion): **keep the money data in Supabase** (code only, no
table dropped), rename to **Health Tracker** ("Health" on the home screen),
bottom bar **Health · + · More**, **deploy when done**.

### Removed

- **91 files** of money code: Summary / Goals / Net worth / Ledger pages,
  Categories and Recurring pages, Dashboard; Account*, AddMoneyModal, Budget*,
  Category*, Celebration, DeltaBadge, FundingByMonth, Goal* (money goals),
  ImportBackupModal, MonthPicker, RecurringTransactionForm,
  SavingsBreakdownList, SpentByDayChart, SummarySection, TodayList,
  Transaction*, `netWorth/`, `icons/` (Rupee + bank icons), IconPicker,
  CollapsibleSection, SettingsRow; `AppDataContext` + `app-data-context`;
  useAccounts / useCategories / useChartPreferences / useGoals / useNetWorth /
  useProfile / useRecurringTransactions / useTransactions; and every money lib
  (accounts, backup, categories, contributions, forecast, format, goals,
  holdings, monthlySummary, netWorth*, profile, recurringTransactions,
  transactions, …, plus `device.js`)
- Picked by reachability, not by hand: a script walked every static and
  dynamic import from `src/main.jsx` after the shell edits, and only files it
  could no longer reach were deleted (leftover Vite template files `App.css`,
  `assets/` kept, out of scope)
- Sign-in no longer calls `claim_device_data` (it linked legacy device goals)
  and the "Linked N existing goals" toast is gone

### Changed

- Routes: `/` → `/health`; tabs are `/health` (eager, the new default) and
  `/settings` (lazy). Old money paths (`/summary`, `/goals`, `/worth`,
  `/transactions`, anything unknown) land on `/health`;
  `/settings/categories` and `/settings/recurring` land on `/settings`
- Bottom bar Health · + · More (3 columns); + sheet shows only the Health group;
  desktop sidebar Health + Settings, titled "Health Tracker"
- Settings: Account, Appearance, Garmin sync, Sign out. Currency, Month starts
  on, Compare with, Balances, Finance and backup are gone. Its mobile title row
  is now its own single "Settings" tab (`SETTINGS_TABS`) — it used to default
  to the money tabs
- `displayPreferences` / `useTheme` keep only the theme (Compare with removed).
  The localStorage key `savings-lite-display-preferences` is **kept** so stored
  themes survive (the pre-paint script in `index.html` reads it)
- `constants.js` holds only `PRIORITIES` (Health goal form)
- Name: tab title, login copy, sidebar, install prompt, manifest
  (`Health Tracker` / `Health`, `start_url` `/health`). Icons unchanged

### Verified

- `vite build` ok; lint 22 errors + 1 warning → **2 errors** (both pre-existing:
  `InstallPrompt` set-state-in-effect, `vite.config.js` `process`)
- Health node tests (goals, stats, sync) all pass
- Harness on the real `App` with a fake Supabase, 375px light + dark: `/`, all
  four money paths and an unknown path → `/health`; old settings sub-pages →
  `/settings`; bar Health · Add · More; + sheet Health only; Settings sections
  Account / Preferences / Health with Light · Dark · Auto, Garmin sync, Sign out;
  Dark toggles the theme; Garmin sync → `/health/sync`; login copy; desktop
  sidebar at 1280px. No overflow, no console errors

### Deployed

- `dpl_4bWJZvAqYcFU72tnEuctoHSLEGjr`, aliased to `savings-tracker-azure.vercel.app` (commit `0bba94c`). Checked live: `/`, `/health`, `/summary`, `/settings/categories` → 200 HTML titled "Health Tracker"; `/api/garmin/sync` without a token → 401; manifest name / short_name / start_url updated; entry JS served as JavaScript
- This deploy also puts the **session 99 phase-2 code** live for the first time

### Not done (manual follow-up)

- **Run `supabase/add_health_goals_weight.sql`** (from session 99) — until then
  Goals shows its setup card and Log weight is disabled
- Money tables and rows stay in Supabase untouched; the `supabase/*.sql` money
  migrations stay in the repo as their record
- TC-630 and TC-636 (real phone) not run

## 2026-12-14 (session 99 — Health section, phase 2)

The user asked to start Health phase 2 (design screens Goals, New goal and the
+ sheet's Health group). Choices: **weight is logged by hand** (no Garmin
scale, so the sync is unchanged) and **pace goals wait for FIT files**.

- **Migration `supabase/add_health_goals_weight.sql`** (not applied yet):
  `health_goals` (metric distance / time / count / steps / sleep / weight,
  optional sport, target, period week / month / year / date, start and end
  date, start weight, priority, `archived_at`) and `health_weights` (one row
  per user per day, kg 20–400). RLS as in `add_health_tables.sql`.
- **Hand-added workouts need no migration:** they go into `health_workouts`
  with `source = 'manual'` and a random `external_id`. Workout reads now take
  Garmin and manual rows; edit and delete only touch `source = 'manual'`.
  History import (`getWorkoutStats`) stays Garmin-only.
- **`src/lib/healthGoals.js`** (pure, unit-tested): goal windows, titles, the
  New goal preview sentence, progress and status (on track / behind / done /
  missed / not started) with a status line built only from real numbers,
  sorting, grouping, the Today pick and the steps target.
  `src/lib/healthGoalsData.js` loads goals plus just enough data.
- **Goals tab** (`/health/goals`, 4th Health tab): sort (remembered), "N of M on
  track" with a segment bar, In progress cards (emerald / rose top edge, value
  of target, %, bar, status line, "View progress" → Progress on that sport, or
  "+ Log weight"), Not started list, New goal, collapsed Finished. Tap = edit
  or remove (archive). Setup card when the migration is missing.
- **New goal sheet**: what to track, sport (distance / time / count only),
  target with unit, by when (weight: Year or Date only), live preview,
  priority. A weight goal starts from the latest logged weight.
- **+ sheet**: Health group with Log weight and Add a workout by hand; the
  watch note stays as the footer line.
- **Today**: Goals card (up to 2, behind first; "Set a fitness goal" when
  none); the steps goal replaces the fixed 10,000. **Daily stats**: Weight
  tile (latest on or before the day, + Log weight) and the steps goal.
- **Activities / Activity**: "By hand" badge; detail shows Source "Added by
  hand", Edit and Delete, and leaves out Climb, Max HR, training effect and
  the FIT note for those workouts.
- Saves fire a Health data event so open Health screens refetch (the + sheet
  sits outside the sync provider).
- Checks: goal unit tests pass; harness at 375px light + dark with an
  in-memory Supabase (all screens, every metric × period preview, create goal,
  log and replace weight, add / edit / delete a workout, remove a goal): no
  overflow, no console errors. Build passes; lint unchanged at 22 errors + 1
  warning (all pre-existing). Not deployed in this session.

## 2026-12-14 (session 98 — Health section, phase 1)

The user linked their design canvas "Personal tracker: health and workouts"
(9 phone screens) and asked to implement it. They chose **two phases**, the
bottom bar **as designed** (Money · + · Health · More), and **summary data now,
FIT files later**. Phase 1 = Today, Daily stats, Activities, Activity detail,
Progress, Garmin sync and the + sheet. Built with the app's own tokens (paper /
ink / accent / `.card`), not the canvas palette, so dark mode keeps working.

### Added

- **Bottom bar** (`BottomNav.jsx`): Money (returns to the last money tab used,
  default `/summary`, active on Summary / Goals / Worth / Ledger) · **+** ·
  Health · More (`/settings`). `navSections.js` holds the path sets and tab
  lists. Sidebar gains Health ("Money & health")
- **+ sheet** (`AddSheet.jsx`): Expense / Income / Transfer open
  `/transactions?new=1&type=<t>`; `TransactionForm` takes `initialType`
  (the reset key includes it). Health line: watch data arrives by itself;
  Log weight / Add workout come in phase 2
- **Health tab** (`src/pages/health/`, lazy persistent tab at `/health`,
  Today eager inside it; `HealthSyncProvider` shares state + sync):
  - `/health` **Today** — status chip, 4 pastel tiles (sleep + bedtime, body
    battery + charge, resting HR + 7-day avg, HRV), steps vs 10,000,
    intensity minutes this week /150, this-week card with Mon–Sun bars,
    latest workout
  - `/health/day/:date` **Daily stats** — partial-sync banner, day pager,
    sleep card with stages and bed/wake times, 7 tiles with sparklines, a
    dashed "Not synced yet · Last: X" tile for data Garmin did not send,
    last 7 nights (pink under 7 h)
  - `/health/activities` — sport chips, month pager with totals, day groups,
    10/50 per page
  - `/health/activity/:id` — 6-stat grid, details, "Not sent by Garmin",
    FIT-update note
  - `/health/progress` — sport + Weeks/Months/Year, summary with change,
    12-bucket bars, this year vs last (cumulative), month calendar + streak
  - `/health/sync` **Garmin sync** — hero in 7 states (setup, never, syncing,
    ok, partial, failed, key expiring), What syncs rows with per-dataset
    status, History import, Connection (editable key-expiry date), Auto-sync
    (30 min / 1 h / 3 h + on open, per device), Recent syncs, endpoint check
- `GarminAutoSync` in `AppShell`: after sign-in, checks 3 s after open, every
  5 min and on returning to the tab; only for someone who has synced before
- `src/lib/healthStats.js` (pure): sports, formatting, raw extras, buckets,
  cumulative year, calendar, streak
- **Server:** partial syncs — each dataset (daily, sleep, HRV, activities)
  records `ok` / `rate_limited` / `failed:<n>` / `empty`; a 429 on one no
  longer fails the whole sync, and only answered datasets' columns are
  written (raw merged over the saved copy). History import pulls one older
  page of 100 activities per sync until a short page. Last 10 syncs logged
- `supabase/add_health_sync_details.sql` — `datasets`, `log`,
  `history_offset`, `history_complete`, `key_expires_on` on
  `health_sync_state`. Without it the function falls back to the old columns

### Changed

- Settings row "Garmin (beta)" → **Garmin sync** → `/health/sync`;
  `/settings/health` redirects there. `HealthBetaPage.jsx` removed (folded
  into the Sync screen)
- `SegmentedTabs` / `PageHeader` take a `tabs` prop (Health: Today ·
  Activities · Progress)

### Verified

- Function tests (scratchpad fake Garmin + fake Supabase): all earlier cases
  plus HRV 429 → partial with saved HRV kept, all 429 → `garmin_rate_limited`
  logged, history paging 100 → 230 → complete, log capped at 10, works
  without the new columns (TC-613…TC-616)
- `healthStats` unit tests: buckets across a year boundary, cumulative,
  calendar, streak, missing raw fields (TC-617)
- Harness at 375px, 24 cases light + dark (every screen, all sync states,
  empty account, missing activity, Add sheet, form type): no overflow, no
  console errors; Money/Health highlight correct; Income/Transfer open
  preselected (TC-618…TC-620)
- `vite build` passes; lint at the 22-error baseline

### Deployed

- `dpl_HxfdwQJeUQQbxzG6GJEb4EXrG5UU` (commit `4a3c9c8`), aliased to
  `savings-tracker-azure.vercel.app` (2026-12-14). Also carries `e80c906`
  (v2 field names, range endpoints) from session 97
- Production checks: `/api/garmin/sync` without a token → `401
  not_signed_in`; `/`, `/health`, `/health/sync`, `/health/activities`,
  `/settings/health`, `/goals` → 200 HTML; `HealthRoutes`, `GarminAutoSync`,
  `SyncPage`, `DayPage`, `ActivitiesPage`, `ProgressPage` chunks served as
  `application/javascript` (TC-622). Note: a missing asset also returns 200
  HTML through the SPA rewrite, so check the content type, not the status

### Not done (manual follow-up)

- ~~Not deployed~~ — **deployed**, see Deployed below
- ~~Run `add_health_sync_details.sql`~~ — **done** by the user 2026-12-14.
  `add_more_category_colors.sql` is still optional
- ~~Not seen with real Garmin data~~ — **done** 2026-12-14: after the
  migration and a sync, the user reports the Sync screen "All caught up"
  (every dataset Synced) and Today + a recent activity matching Garmin
  Connect (TC-609, TC-610, TC-621 pass)
- **Phase 2 not started:** fitness Goals, New goal, Log weight, add a workout
  by hand. **FIT files not started:** route map, splits, pace/HR chart, HR
  zones, best efforts
- Goal contribution history (session 96 ask) still not started; seller
  website on hold

## 2026-12-13 (session 97 — Garmin connection, proof of concept)

The user wants the savings tracker to grow into a personal tracker (health,
workouts) and asked first whether Garmin Connect and Apple Health can connect
to a web app. Research: Garmin **yes** (free Personal API key since Oct 2026,
pulled by a server); Apple Health only via an iPhone app pushing data. The user
chose the Garmin personal key, skipped Apple Health for now, and "only mine for
now". Built a proof of connection, not the health design.

### Added

- **First server code:** `api/garmin/sync.js` + `api/_lib/garmin.js` (see
  `architecture.md` → Server code). Key → 24 h token (cached 23 h per warm
  instance) → daily summary, sleep, HRV per day (3 at a time) + last 30
  activities → upsert. Error codes: `not_signed_in`, `garmin_not_configured`,
  `garmin_key_invalid`, `garmin_rate_limited`, `migration_missing`,
  `sync_failed`; the last error is stored on `health_sync_state`
- `?probe=1` — status + field names for each endpoint, no values, no token.
  The page's **Check Garmin endpoints** button calls it (`probeGarmin()`) and
  **Copy details** copies the field names for pasting back
- `supabase/add_health_tables.sql` — three tables with RLS (F-175)
- **Settings → Health → Garmin (beta)** (`src/pages/HealthBetaPage.jsx`,
  lazy route `/settings/health`): status card with last sync and **Sync now**
  (44px), setup steps when not configured, 14 days of steps / sleep / resting
  HR / HRV / Body Battery, recent workouts. Auto-syncs on open when the last
  sync is over 6 h old (or never), not when the tables are missing

### Changed

- `vercel.json` rewrite excludes `/api/`; `eslint.config.js` Node globals for
  `api/`

### Verified

- Function tests with fake Garmin + fake Supabase (TC-601…TC-606): 401 without
  or with a bad JWT, 405 on DELETE, `garmin_not_configured` without calling
  Garmin, `garmin_key_invalid` stored as last error, `migration_missing`, first
  run = 30 days + 1 in-range workout, second run = 1 day with no duplicate rows
  and the token reused, probe leaks no values or token
- Page harness at 375px light + dark in five states (filled, empty, not
  configured, key invalid, tables missing): no overflow, no console errors,
  auto-sync only when stale (TC-607…TC-608)
- `vite build` passes; lint at the 22-error baseline

### Deployed

- `dpl_7XemWt4e28gyMFWpLozAAFXnyhap`, aliased to
  `savings-tracker-azure.vercel.app` (2026-12-13). This deploy also carries
  session 96's Savings filter
- Production checks: `/api/garmin/sync` without a token → `401
  not_signed_in` JSON (function live, rewrite leaves `/api/` alone); `/`,
  `/settings/health`, `/settings/recurring`, `/goals` → 200 HTML (TC-52); the
  `HealthBetaPage` chunk is served
- The user ran `add_health_tables.sql` and added `GARMIN_PERSONAL_API_KEY`
  in Vercel before this deploy

### Fixed after the first deploy (same session)

- On the phone, both Sync now and Check Garmin endpoints showed "Garmin did
  not respond". The token path was wrong (404). Token, daily-summary and sleep
  paths now follow Garmin's official client; errors carry a `detail` with
  Garmin's status. Tests 7–8 added (plain-text token, token 404). See
  `error-history.md` 2026-12-13
- Deployed as `dpl_6ozDsUfF4vyat1TJ5oZfkRJR9PtJ`; `/api/garmin/sync` → 401
  without a token, `/` and `/settings/health` → 200, new `HealthBetaPage`
  chunk served. Waiting on the user's Sync now + endpoint check
- **Second report from the phone:** connected; sleep (6h 57m, 7h 27m) and 2
  workouts arrived, but steps / resting HR / HRV / Body Battery were blank,
  and the endpoint check said `garmin_rate_limited`. Fixed: real v2 field
  names, range endpoints (4 Garmin calls per sync instead of ~90), always the
  last 30 days, per-night sleep fallback. Tests 0–10 + 7b pass. See
  `error-history.md` 2026-12-13 (second row)

### Not done (manual follow-up)

- ~~Not deployed~~, ~~run the migration~~, ~~add the key~~ — **done**, see
  Deployed above
- After deploy: Settings → Garmin (beta) → **Check Garmin endpoints**, then
  **Copy details** (field names only) and paste them back; fix `ENDPOINTS` /
  field picks if any path is not 200 — the paths are unverified (TC-609)
- Then Sync now and compare yesterday with the Garmin Connect app (TC-610)
- ~~Re-check deep-link refresh after the rewrite change (TC-52)~~ — pass

## 2026-12-07 (session 96 — Savings filter on the Ledger)

The user asked for a goal's contribution history when tapping a goal, then
said "or … on the ledger page, give me a filter to separate savings, incomes
and expenses". Built the Ledger filter. The goal history was not started.

**Deployed 2026-12-13** with session 97: `dpl_7XemWt4e28gyMFWpLozAAFXnyhap`.

### Added

- **Savings** chip on the Ledger: All · Expense · Savings · Income · Transfer
- `isSavingsExpense(tx, goalLinkedIds)` in `transactionGoal.js`: an expense whose
  category is a savings category, or that is linked to a goal. Same split as
  the Month summary's `expenses` vs `savings`

### Changed

- **Expense no longer lists savings rows.** Before, Expense showed SIPs and
  goal top-ups alongside food and rent. Now the two chips don't overlap
- Savings and Expense both read the server's `expense` slot and split it on
  the client, so switching between them makes no extra query. Pagination,
  the "1–n of n" count and the empty state use the filtered list. The empty
  Savings state explains what counts as savings
- After adding a transaction, the filter resets to All only if the new row
  would be hidden by it (previously this compared only `type`)

### Notes

- A goal-linked expense filed under an **ordinary** category (old rows from
  before session 91) shows under Savings here, as its green highlight already
  implied, while the Month summary counts it as an expense. Rare; left as is
- The "Spent by day" chart is unchanged and still totals every expense in the
  fetched slot, savings included

### Verified

- Harness at 375px, light and dark, with mocked data: Food, Rent, an Equity
  SIP, a goal-linked PPF, Salary and a transfer
  - All shows every row; Expense shows Lunch and Rent; Savings shows SIP and
    PPF; Income shows Salary
  - Fetches went all → expense → income → transfer; Savings made none of its own
  - No overflow and no console errors
- `vite build` passes; lint stays at the 22-error baseline

## 2026-12-07 (session 95 — a deleted goal came back on screen)

The user: the Goals summary card "did not get updated when I deleted a goal"
(IND Money), and asked whether the card counts other savings too. The card
counts **goals only**, completed ones included. Their screenshot added up
exactly to the four visible goals plus a ₹1,25,000/₹1,25,000 completed goal,
which turned out to be IND Money itself. After a reload it was gone, so
the **server delete had worked** and the open tab was showing a stale list.

### Fixed

- **Out-of-order goals refreshes.** Every goals fetch (bootstrap and
  `refreshGoals`) now takes a number from `goalsRequestRef`; only the newest
  may write `goals` (or `goalsError`). Before, a slower refresh started before
  the delete could land after the optimistic removal and put the goal back.
  Reproduced in a harness against the old code: the screen returned to
  exactly the user's "27% · ₹2,13,000 of ₹7,75,000 · 3 funded · 2 not
  started · 1 completed", with IND Money under Completed
- **Bootstrap backfill** (`backfillGoalCategories`) now merges
  `linked_category_id` into the current list instead of replacing it with the
  bootstrap snapshot
- **Foreground refresh.** When the app is visible again after being hidden for
  30 s or more, goals and accounts refetch in the background and transactions
  are marked stale. Before, goals loaded once per page load, so a goal deleted
  on the phone stayed on an open iPad tab until a manual reload
- **Faster goal create/update/delete.** The linked-category refresh no longer
  blocks the optimistic update. It runs right after (`afterGoalCategoryChange`),
  so a deleted goal leaves the screen after one round trip instead of three

### Unchanged

- `goalSummary.js` / `GoalsOverviewHeader.jsx`: their sums were already right.
  Completed goals stay in the summary totals (the card says "1 completed")

### Verified

- Harness at 375px, data modules mocked, the old and new providers side by side:
  - **Delete during a slow refresh.** Old code: the goal comes back. New
    code: it stays gone, and the summary reads 14% · ₹88,000 of ₹6,50,000
  - **Deleted on another device, hidden 31 s, then visible.** Old code: the
    list is still stale. New code: it updates
  - **Hidden 5 s.** No refetch
  - Create and update still apply. No page errors
- `vite build` passes; lint stays at the 22-error baseline

### Deployed

- `dpl_EsETa2uixFTny5GobsaEm3wyzo3V`, aliased to
  `savings-tracker-azure.vercel.app`. The live `AppDataContext` chunk carries
  the `visibilitychange` listener; `/goals` returns 200

### Not done (manual follow-up)

- **Not seen with real data.** To check on the iPad and phone: delete a goal
  on one device, switch to the other after more than 30 s, and the goal and
  summary update without a reload. TC-597 is `not-run`

## 2026-11-13 (session 94 — Frequent row shows up to 12 categories)

The user: "I need more recommended categories … more than 6." Asked how
many; they chose **up to 12**, still only categories used at least twice in
the last 90 days.

### Changed

- `buildFrequentCategories` default `limit` 6 → 12 (`lib/categoryUsage.js`).
  Query, ranking, the ≥ 2-use rule, duplication in the full list and where
  the row shows are unchanged; the 500-row usage cap is far above 12 × 2

### Verified

- `vite build` green; lint 22 errors = baseline
- node checks: 15 categories used ≥ 2× → 12 returned in count order; single
  uses still dropped; explicit `limit` honoured; TC-581/582 cases re-run
  (TC-593)
- Harness 375px, light + dark, 15 used categories: 12 chips in four rows,
  all 44px, above "Save to a goal", goal category excluded, no overflow
  (TC-594)

### Deployed

- `dpl_J51XDPB9FhnJ814wK6b2WnPJRM4v`, aliased to
  `savings-tracker-azure.vercel.app` (`▲ Aliased`, exit 0); root 200; the live
  `TransactionForm` chunk carries `limit:n=12`. Commit `dfdf8a4` on `master`.
  This fresh container had no `.vercel/project.json` (gitignored); re-created
  it from the known project/org ids before deploying

### Not done (manual follow-up)

- Signed-in check with real data (TC-586 still `not-run`)

## 2026-11-04 (session 93 — goal end date picker fixed)

The user: "Tap to change the end date of goals is not working."

### Fixed

- **Goal end date opens the picker again.** `DatePickerField` (GoalForm) was
  a button that called `showPicker()` on a hidden `sr-only` date input; iOS
  Safari ignores that, so the tap was lost. The real `<input type="date">` now
  sits transparent over the styled field, so the tap opens the native picker
  on every platform. New `lib/datePicker.js` (`showNativePicker`) also asks for
  the picker on click, for desktop Chrome, inside try/catch. Same look; the
  field is now focusable, labelled by "End date", with a focus ring
- **Saving an overdue goal** no longer silently fails: the input's `min`
  (tomorrow) made native validation reject the unchanged old date before
  `onSubmit`. The form is now `noValidate`; `validateForm` keeps the rules
- **Add transaction "Pick date" chip**: same hidden-input pattern, same fix.
  An emptied value (iOS "Clear") keeps the previous date rather than blanking
  the required field

### Verified

- `vite build` green; lint 22 errors = baseline, none new
- Harness at 375px, touch + mobile emulation, light and dark:
  `elementFromPoint` at the field's centre is the date input (was the button);
  a tap focuses it and opens Chromium's calendar; picking 2027-03-15 shows
  "Mon, 15 Mar 2027" and saves `end_date: '2027-03-15'`; `getByLabel('End
  date')` resolves; new-goal placeholder intact; no overflow (TC-587…TC-589)
- Overdue goal: **old code** — 0 saves, `validationMessage` "Value must be
  11/05/2026 or later"; **new code** — saves with the old date kept; changing
  it to a past date still shows "End date must be in the future" (TC-590)
- Transaction chip: tap lands on the input; a picked date shows "Oct 2, 2026"
  and is submitted; Today still toggles it back to "Pick date" (TC-591)

### Deployed

- `dpl_AbDoRCp8SXzKdpJf6UFFYxuk6eNq`, aliased to
  `savings-tracker-azure.vercel.app` (`▲ Aliased`, exit 0). Root and `/goals`
  return 200; the live `GoalForm` chunk has `noValidate` and the
  `datePicker` chunk `showPicker`. Commit `644782d` pushed to `master`

### Not done (manual follow-up)

- **Real-phone check** (TC-592): headless Chromium can't drive the iOS
  wheel. Tap the goal end date on the iPhone and confirm the picker opens and
  the date saves

## 2026-10-28 (session 92 — "Frequent" categories row on Add transaction)

The user: "Frequently used categories should be displayed first on add
transaction screen." Asked how; they chose **a Frequent row on top with the
full list unchanged below** (over moving chips out of their groups, or
re-sorting every group by use).

### Added

- **Frequent row** at the top of the Add transaction category picker: up to 6
  categories used at least twice in the last 90 days, most-used first (ties →
  most recently used, then picker order). They also stay in their usual group,
  so the full list never shifts; picking either copy selects both
- `getCategoryUsage({ days: 90, limit: 500 })` in `lib/transactions.js` — a
  bounded, narrow query (`category_id, transaction_date, created_at`; expense and
  income only). `TransactionsPage` refetches it every time the Add sheet opens,
  so it reflects the last save. On failure it resolves to `[]` and the row is
  simply absent — never blocks the form
- `lib/categoryUsage.js` (pure): `buildFrequentCategories()` and
  `frequentChipLabel()` — a subcategory whose name another category shares
  reads "Bills · Other" in the Frequent row, where its group heading is gone

### Notes

- Not shown when editing, for transfers, or when nothing qualifies (a new user
  sees today's layout). Goal-linked categories are excluded — goals have their
  own "Save to a goal" row directly below
- Income gets its own Frequent row from income usage (the selectable list is
  per kind)
- No migration; only columns every schema version has

### Verified

- `vite build` green; lint 22 errors = the existing baseline, none new
- `buildFrequentCategories` checked in node against fixtures: ranking, recency
  tie-break, single-use / unknown / null ids dropped, cap of 6, empty and bad
  input; `frequentChipLabel` disambiguation (TC-581, TC-582)
- Harness at 375px, light and dark: row first, above "Save to a goal"; 6 chips,
  all 44px; goal category and the once-used category excluded; tapping a
  Frequent chip sets `aria-pressed` on both copies; no horizontal overflow; no
  row with empty usage, when editing, or on Transfer; Income shows its own
  (TC-583…TC-585)

### Deployed

- `dpl_FNAz2srXRD4oV1m43B2YipURfMRw`, aliased to
  `savings-tracker-azure.vercel.app` (`▲ Aliased`, exit 0). Root and
  `/transactions` return 200; the live `TransactionForm` chunk contains
  "Frequent categories" and the live `transactions` chunk the new usage query.
  Commit `76a92f2` pushed to `master`

### Not done (manual follow-up)

- **Signed-in check** (TC-586): the real 90-day query runs only behind sign-in

## 2026-10-12 (session 91 — goals are categories in the Add transaction picker)

The user: "Adding to goals should be enough — do not make the user select an
Equity category. Goal and category are essentially the same."

### Changed

- **One picker for expenses: "Category or goal".**
  - A **"Save to a goal"** row of goal chips (pastel in the goal's colour,
    target icon) sits above **"Or a category"**.
  - Picking a goal **is** the category, and the two choices clear each other.
  - The separate "Goal (optional)" section is gone for expenses.
- **Saving a goal pick.** `TransactionsPage.handleSubmit` resolves the goal's
  own savings category with `ensureGoalCategory` (creating it on first use) and
  fills the snapshot. This is the same path Goals → Add money already used, so
  the money still counts once, via the goal, and lands under the goal in
  Activity.
  - Without the goal↔category migration the snapshot still carries the goal's
    name and colour.
- **Smart preview line**, for example "Saves to Bali trip · 40% → 45%".
  - It turns into a "converts INR → USD" note when the account and goal
    currencies differ.
- **Goal order:** unfinished goals come first in deadline order, and finished
  goals sit last so they can still be topped up.
- **Validation:** an expense needs a category **or** a goal, and the error text
  says so. Income still requires a category; it keeps an "Also add to a goal
  (optional)" row as before.
- **Editing a goal entry** shows that goal as the selected chip, with "Delete
  and re-add to move it", instead of a category list the edit would not apply
  to. Its saved category is kept.

### Verified

- **Component harness in Chromium at 375px, light and dark** (temporary page,
  deleted):
  - The label reads "Category or goal". Goal order is open goals first, then
    the completed one.
  - The goal-linked category is not duplicated in the category rows.
  - Picking a goal shows "Saves to Bali trip · 40% → 45%" and submits
    `category_id: null, goalId: g1` with no error.
  - Picking Equity afterwards leaves only Equity selected.
  - **Income:** the optional goal row is shown with no "Save to a goal" row,
    and a goal alone is rejected with "Select a category". No page errors.
- **Build green; whole-tree lint 22 errors + 1 warning**, unchanged.

### Not done (manual follow-up)

- **Signed in:** add an expense by picking only a goal, then check the
  following (TC-576):
  - The Activity row shows the goal's name and icon.
  - The goal's progress rises.
  - Summary counts it under "Saved" and not under spending.

### Deployed

- **Merge:** `master` fast-forwarded to `2d843b1` and pushed.
- **Deploy:** `dpl_CKoU6Zzbg2mNDX5kryB268KSzDWJ`, `▲ Aliased` to
  `savings-tracker-azure.vercel.app`, `EXIT:0`.
- **Live check:** `/` returns 200. The deployed `TransactionForm` chunk
  contains "Save to a goal", "Or a category", "Select a category or a goal" and
  the "Saves to" preview.

## 2026-10-12 (session 90 — pastel category chips in 12 shades, merged mobile top bar)

The user asked for colourful pastel category chips and a smarter merge of the
top bar with the horizontal nav. They chose **"tabs become the title"** for the
bar and **"pastel + more shades"** (12 colours) for the chips.

### Added

- **Six new category colours:** `orange`, `sky`, `pink`, `lime`, `fuchsia`,
  `teal`. There are now 12 in `COLOR_PALETTES`.
  - Each new colour has `fill`/`fillDark` hexes validated with the dataviz
    validator. Both light (`#fffdf9`) and dark (`#201c17`) come back **ALL
    CHECKS PASS** on adjacent pairs. The worst CVD values are 7.2 and 6.8,
    which are legal only with labels, and every chart has them.
  - Each new colour also has a `fallback` base id.
- **`pastel` / `pastelOn` fields on all 12 palettes.**
  - Idle chips are `bg-{h}-50 text-{h}-800 ring-{h}-200`.
  - The selected chip is `bg-{h}-100 text-{h}-900 ring-2 ring-{h}-500`,
    with a ✓ in place of the icon, so selection never rests on colour alone.
- **`supabase/add_more_category_colors.sql`** (optional, re-runnable). It
  widens `categories_color_check` to the 12 ids. Goals and accounts keep 6.
- **`isColorCheckViolation()`.** `createCategory` / `updateCategory` retry once
  with the base fallback on `23514`. The result is flagged `colorFellBack`, and
  Settings › Categories shows a toast naming the migration.
- **`leastUsedColor()`.** New categories default to the least-used hue rather
  than indigo.

### Changed

- **Pastel chips:** every category chip, in the Log sheet, the recurring form
  and Settings, is tinted in its own pastel. The Log sheet goal chips are
  pastel in the goal's colour.
- **Goal form preset chips** get a fixed display hue (Home indigo, Travel sky,
  Emergency rose, Health emerald, Other amber). Nothing is stored.
- **Colour pickers:** the goal and account pickers use the six base colours
  only (`GOAL_ACCOUNT_COLOR_PALETTES`), because their CHECKs are unchanged.
  Settings › Categories shows all 12 swatches (two rows of six at 375px).
- **Dark mode:** the `.dark` overrides now cover all 12 hues across `bg-50`,
  `bg-100`, `text-700/800/900` and `ring-200`.
- **Merged mobile header.** `PageHeader` + `SegmentedTabs` are one row below
  `lg`:
  - The **active tab is the page title** (21px display face). The other tabs
    sit at 13px and scroll sideways, with a right-edge fade only when they
    overflow, and the active tab is scrolled into view on navigation.
  - The More tab reads **"Settings"** when it is active.
  - The real `<h1>` is kept as `sr-only` on mobile and is visible on desktop.
    The mobile subtitle line is dropped.
  - The header goes from about 110px to **56–58px**.
  - On phones the Goals "New goal" and Worth "Add" actions are 44px icon-only
    buttons with aria-labels, and labelled from `sm` up.

### Verified

- **33 SSR assertions** (`vite build --ssr`, with a mocked Supabase client):
  - All 12 palettes have every field, and each fallback is a base id.
  - `leastUsedColor` picks correctly.
  - A colour CHECK `23514` is detected, and an unrelated `23514` is not.
  - **Without the migration** a pink create retries as rose with the flag set.
    A base colour inserts once. **With the migration** teal is kept. Update
    falls back too.
  - Chip idle and selected classes render, and the ✓ appears only when
    selected.
  - The header renders a large active label (Month / Settings / Ledger), a
    real h1, and no separate pill track.
- **Harness screenshots** at 375 and 390, light and dark (temporary page,
  deleted):
  - All chips are 44px, with no horizontal overflow and no page errors.
  - The lowest chip text contrast is **6.84:1** light and **7.3:1** dark.
  - Every header is 56–58px tall and its active tab is fully on screen.
- **Build green; whole-tree lint 22 errors + 1 warning**, unchanged.

### Not done (manual follow-up)

- **Run `supabase/add_more_category_colors.sql`** in the Supabase SQL editor to
  unlock orange / sky / pink / lime / fuchsia / teal. Until then those picks
  save as their base fallback and a toast says so.
- **Signed-in screens not seen with real data** (the same limitation as
  session 89).

### Deployed

- **Merge:** `master` fast-forwarded `b50810e → 5d849ad` and pushed.
- **Deploy:** `dpl_AkSwD5zBoG6aFRRARTPuBxet1mb4`, `▲ Aliased` to
  `savings-tracker-azure.vercel.app`, `EXIT:0`, deployed from the cloud
  environment with `VERCEL_TOKEN`.
- **Live check:** `/` and `/settings` return 200. The deployed chunks contain
  `bg-fuchsia-50` (constants + CSS), `no-scrollbar` and the active-label logic
  (PageHeader), `pastelOn` (CategoryChip, GoalForm) and the migration hint
  (CategoryTreeManager).

## 2026-10-10 (session 89 — category icons + 44px chips, Goals and Summary improvements)

The user asked for bigger category chips with icons, and better Goals and
Summary screens. They chose Lucide icons over emoji, and **bigger chips with an
icon** over an icon-tile grid. They also chose not to add any new features
outside those three areas this session.

### Added

- **Category icons**, with no migration. `categories.icon` has existed since
  `phase2_finance.sql` and was never used. New `lib/categoryIcons.js` holds a
  curated set of 51 statically imported Lucide icons (stable string ids), plus
  `defaultIconForName()` (ordered keyword rules) and `getCategoryIconId()`. The
  order of resolution is: stored id, then `target` for goal-linked categories,
  then the name default, then `tag`. `CategoryIcon` is always `aria-hidden`
  because the name label stays the identity.
- **Icons appear on** the transaction rows (in place of the 3px dot), the Today
  list, the tiles, the tooltip, the sparklines, the savings breakdown, the
  category modal header, the recurring list, goal cards, goal detail and the
  goal form chips.
- **Icon picker in Settings › Categories.** Tap a chip to change its icon. The
  add forms preview a name-based icon that the user can override. All six
  colours are offered (it was 4). Delete is a 44px target.
- **Goals:**
  - A collapsed **Completed** section, with a "Reached <date>" line.
  - A **sort** control (Deadline / Progress / Priority / Name, kept in
    localStorage).
  - A **New goal** button in the header.
  - A one-line **pace** on each card: "On track · ₹X/mo", "Behind · ₹X/mo" or
    "Past due · ₹X to go".
- **Summary:**
  - The headline is now **Net this month** (income − spent) with a delta, plus
    the **savings rate**, which used to be computed and never shown.
  - **Biggest changes:** the top 3 movers by absolute amount, built on
    `joinCategoryComparison`. They include new and gone categories, and tapping
    one opens the category's transactions.
  - A collapsed **Income by category** list (`byIncomeCategory`, previously
    unused).
  - **Balances** is now collapsed by default.

### Changed

- **Shared `CategoryChip`** (`min-h-11`, icon + name) replaces the duplicated
  ~28px chip in `TransactionForm` and `RecurringTransactionForm`. The Goal,
  Date, Repeat and frequency chips are also 44px now (`lib/chipStyles.js`).
- **Goal detail:** six facts, each shown once (the due date used to appear three
  times), including a Forecast cell. `FundingByMonth` puts the values on the
  bars (k / L / Cr) and quotes the forecast's pace, so the two numbers agree.
- **Goal card:** the bar colour comes from `palette.fill`, the same as the top
  edge. Goal chips use tokens instead of hardcoded hex. The goal form category
  chips wrap instead of using five equal `flex-1` cells, which truncated
  "Emergency".
- **Goals overview header:** one block per currency. The "Not started" total is
  per currency.
- **"To goals" cell renamed "Saved".** It shows category savings + goal savings,
  while the breakdown below it has its own "To goals" subtotal.
- **Styling:** the duplicate "Monthly summary" `h2` is removed. The category
  chart popover, tooltip and tiles, the category modal, the goal detail and the
  track-status chips use paper/ink tokens.
- **Dark mode:** `.dark` overrides for the six `bg-*-50` / `text-*-700` palette
  tints. Selected chips and the icon discs had stayed light pastel.
- **Removed:** dead `GoalsProgressBars.jsx`.

### Fixed

See `error-history.md` 2026-10-10.

- **Day strip and heatmap with `month_start_day ≠ 1`.** They now walk the real
  period through `buildPeriodDays`.
- **"today" label on past months.** It now appears only when the period
  contains today.
- **Backdated Add money dated today.** Fixed with `contributionTimestamp`.
- **Compare with and theme stale on Summary.** Fixed with
  `subscribeDisplayPreferences`.
- **Overdue goal not editable without moving its deadline.**
- **No celebration when a goal is funded from the Log sheet.**
- **Overview header showing `goals[0].currency` only.** Each currency now has
  its own block.
- **Mixed-currency "not started" total printed as INR.**
- **Card bar colour ≠ top-edge colour** for cyan and violet.

### Verified

- **79 data-layer and render assertions** via `vite build --ssr`:
  - All 12 starter names and 5 goal presets map to the intended icons. The
    "Insurance premium" (`emi`) and "Credit card" (`car`) collisions are fixed.
  - An invalid stored id falls back to the name default.
  - A start-day-25 period runs 25 Oct → 24 Nov, and 3 Nov lands in column 10.
  - Saved = category savings + goal savings, and cash flow = income − spent.
  - Top movers include isNew and isGone.
  - A goal is complete at exactly 100% and not at 99.99%.
  - A backdated contribution lands in its own month's bucket.
  - Per-currency totals are correct.
  - Card pace text renders for on-track, behind and overdue goals.
- **Component screenshots in headless Chromium, at 375 and 390, light and
  dark.** These used a temporary sample-data page, since deleted.
  - Every Log sheet chip measures **44px**.
  - Icon sheet cells are 44px.
  - No horizontal overflow, and no page errors.
  - One fix came out of this: the tile icon moved to the % line so narrow tiles
    don't truncate names.
- **Build green; whole-tree lint 22 errors + 1 warning** (baseline 23). An
  unused `Trash2` import went away, and nothing was added.

### Not done (manual follow-up)

- **Authenticated screens not seen with real data.** This container has no
  Supabase keys and the user's login can't be used. To check after deploy:
  - Summary hero, Biggest changes and Income list.
  - Goals list and Completed section.
  - Settings › Categories icon sheet saving to the DB.
  - That `contributions.created_at` accepts a client value under the
    production RLS (TC-563).
- ~~**Deploy:** run `npx vercel --prod` from a machine with the Vercel CLI
  logged in.~~ **Done 2026-10-11**, see Deployed below.
- **`NetWorthTrend` still uses `formatCurrencyCompact`.** That is the en-IN
  Intl compact format which renders thousands as "T". Not touched this session.

### Deployed

- **Merge:** `master` fast-forwarded `2a0af72 → dc7da3b` and pushed on
  2026-10-11. No merge commit was needed.
- **Deploy:** `dpl_BSd1noHBcLftKpk8daxbTpQFX5z4`, `▲ Aliased` to
  `savings-tracker-azure.vercel.app`, `EXIT:0`.
- **How it was deployed:** from the Claude Code cloud environment. That
  environment now allows `vercel.com` / `api.vercel.com` and holds a
  team-scoped `VERCEL_TOKEN` (an environment variable, never committed).
  - `vercel whoami` returns "User not found" for a team-scoped token. That is
    expected and not a failure; the token can still read and deploy the
    project.
  - The project was linked by writing `.vercel/project.json` by hand
    (`prj_v7KAWRAWR8Bcr7m8SaFbpAgBcE1Y`, `team_hVEIaSPWKtsksRE2DAob5HqA`).
    `.vercel` is gitignored.
- **Live check:**
  - `/` and a direct `/goals` load both return 200, and the new entry is
    `index-Biwc623I.js`.
  - The deployed chunks contain the new strings: "Biggest changes", "Net this
    month" and "Savings rate" (AuthenticatedRoutes); "Reached" (HomePage and
    GoalDetailModal); "Past due" (HomePage); "Change icon for"
    (CategoryTreeManager); and the 44px `CategoryChip` classes.

## 2026-09-28 (session 88 — category summary: real heatmap, sparklines, comparatives)

The category summary had one visualisation and one comparative hidden behind a
hover. It now has three of each, and the palette has been **measured** rather
than eyeballed.

### Added

- **`CategoryHeatmap`** — rows = categories, columns = days, cell darkness =
  spend, from a **sequential single hue**. Identity comes from the row label,
  never the colour. Horizontal scroll rather than squeezing 31 columns into
  375px; the tooltip sits *under* the grid because the parent card is
  `overflow-hidden` and would clip a floating one
- **`CategorySparklines`** — small multiples with name, total, share and a
  delta badge. A single data point renders a dot, not a degenerate line
- **Chart-type switcher** (Tiles / Heatmap / Trends) in the existing settings
  popover; persisted via `chartPreferences`
- **`buildCategoryDayMatrix` / `buildCategorySeries` / `joinCategoryComparison`**
  in `monthlySummary.js`

### Changed

- **Comparatives on every mode**: vs previous period (reusing `percentDelta`,
  `DeltaBadge` and the Compare with setting), budget on the chart face, and
  persistent share of total
- **Category palette hexes retuned**, ids unchanged; `COLOR_PALETTES` gains
  `fillDark`

### Fixed

- **Sub-category budgets never reached their tile** — two code paths keyed the
  same entity differently
- **`saveChartPreferences` threw in private mode** — missing try/catch
- **Over-budget was invisible for rose categories** — the status hex equalled
  the rose fill
- `role="img"` removed from a container full of focusable buttons

### Design notes

- **The old chart was not a heatmap.** Hue carried identity while alpha carried
  magnitude — two jobs in one channel — and `flexBasis` clamped to a 24% floor
  means flexbox only approximates area. Making the new ramp sequential fixes the
  encoding *and* sidesteps the palette problem, since cell colour no longer
  means "which category"
- **The palette failure was measured, not guessed.** violet↔indigo sat at ΔE 6.3
  for NORMAL vision (floor is 15) and 0.8 for protan. Light now passes all
  checks. Dark cannot: an exhaustive search of every six- **and five**-colour
  subset of the reference palette found **zero** passing all-pairs on a dark
  surface. Hence labels everywhere — they are what makes the palette legal, and
  the code comment says so
- **Ratios are against the global max cell, not each row's own max**, so one
  ramp reads consistently across rows. Per-row normalisation would make a small
  category's busiest day look like the biggest spend on the chart
- **Zero new queries.** The matrix reads the `transactions` prop the chart
  already had; the comparison reads `prevSummaries[].byExpenseCategory`, which
  was computed every render and thrown away

### Verified

- **24 data-layer assertions + 14 render cases** via `vite build --ssr`,
  including the sub-category budget regression (5000, not 0), a category present
  in only one period surviving the join, income and other-currency exclusion,
  empty states, single category, 12 categories, and single data point
- **A guard that no categorical hue leaks into heatmap cells** — the encoding
  rule is now enforced by a test, not by intention
- Palette re-validated with the dataviz validator: light **ALL CHECKS PASS**;
  dark at the documented floor
- Both themes screenshotted at 390px — no overflow, 240 cells (8 × 30) correct
- Build green; whole-tree lint **22, one better than the baseline of 23**
  (fixing the bucket removed a long-standing `categoryMap` unused-var)
- Console clean

### Deployed

- `dpl_EeL2KzNrS2bn93pqYfZY3ceFPkM5` — `▲ Aliased` to
  `savings-tracker-azure.vercel.app`, `readyState: READY`. Commit `533bb79`,
  `--scope singhnitin-6610s-projects`
- **Proven live per chunk**: `By day`, `Heatmap` and `Trends` in the deployed
  `CategoryBreakdownChart-*` chunk; the retuned palette in `format-*`, which
  carries the new `#2a78d6` and **no** old `#6366f1`
- **Old hexes traced rather than assumed gone**: `#6366f1`/`#10b981` survive
  only in `Celebration-*` (confetti, deliberately untouched), and `#8b5cf6` in
  the palette chunk is the *new* dark violet, not a leftover
- `/`, `/summary`, `/worth`, `/transactions` all 200

### Not done (manual follow-up)

- **Nothing verified against real data.** All three modes sit behind sign-in, so
  everything here is proven by fixture and isolated render. The heatmap with a
  real category count is the thing most worth a look. TC-542…TC-548 `not-run`
- **Dark-mode category colours remain at the documented floor** — emerald↔cyan
  ΔE 11.9 normal-vision. Labels mitigate it; only cutting the palette below six
  would fix it outright, which needs a DB migration
- Treemap and ranked-bar modes were offered and not chosen; `byIncomeCategory`
  is still computed and unused

## 2026-09-20 (session 87 — redesign part 3 of 3: Log sheet, Compare with, dark mode)

The last two artboards. **All eight are now implemented**, except Insights and
Suggestions, which remain deferred by decision.

### Added

- **Dark mode — Light / Dark / Auto** (`F-158`). Not a utility migration: the
  neutral ramp is defined as CSS custom properties in `index.css` and inverted
  under `.dark`, so the ~394 un-migrated `slate` utilities adapt with **no
  call-site edits**. `darkMode: 'class'`; `src/lib/theme.js`,
  `src/hooks/useTheme.js`, `src/lib/displayPreferences.js`
- **Pre-paint script in `index.html`** — the `<body>` carries an inline
  background and paints before React, so without this a dark user gets a light
  flash on every load. It mirrors `resolveTheme()`; the two must stay in step
- **Compare with — last month / last year** (`F-159`)
- **Log sheet additions** (`F-160`): Today / Yesterday / Pick date chips, a
  `Name · ₹X left` account hint, and a compact `↻ Repeat` toggle

### Changed

- 27 `bg-white` → `bg-surface` across 14 files, plus 8 in `index.css`
- `tailwind.config.js` — every themed family now `rgb(var(--x) / <alpha-value>)`

### Design notes

- **Two traps, both hit and both fixed.** First: storing the variables as *hex*
  broke the build — Tailwind cannot compute `focus:ring-brand-500/20` from
  `var(--brand-500)`. There are 18 alpha modifiers in the app, so the variables
  store **RGB channel triples** and the config wraps them. Second: theming
  Tailwind's `white` would have fixed 27 `bg-white` surfaces while breaking 35
  `text-white` labels on accent buttons — so **`white` stays literal** and the
  surfaces were renamed instead
- **The ink tiers derive from one `--ink` triple**, so light and dark cannot
  drift apart
- **F-141 was not reversed.** The two-step wizard stands; only additive parts
  of artboard 1f were taken, at the user's direction

### Verified

- **16 helper assertions** via `vite build --ssr`: theme resolution across both
  media states, preference loading with absent / corrupt / unknown values, and
  date-chip round-trips across month and year boundaries
- **Dark and light both confirmed in a real browser**, by computed style rather
  than by eye: inverted ramp (`text-slate-900` → light, `bg-slate-50` → darkest),
  working alpha (`bg-accent/25` → `rgba(133,144,245,.25)`), derived ink tiers,
  and **`text-white` still pure white** — the regression this design could most
  easily have caused
- **The flash test passed**: with dark stored, the pre-paint script sets the
  class, `color-scheme`, boot background and theme-color before first paint
- `auto` follows the OS (system dark → dark applied)
- Build green; whole-tree lint **23 errors, identical to HEAD** — zero added
- Login screen checked in **both** themes; screenshots taken

### Deployed

- `dpl_GM4zBbK4DKziysof3sV1kBLrvejN` — `▲ Aliased` to
  `savings-tracker-azure.vercel.app`, `readyState: READY`. Commit `92defac`,
  `--scope singhnitin-6610s-projects`
- **Proven live per artefact**: the pre-paint script is in the deployed HTML,
  the CSS chunk carries `.dark`, `--slate-900` and `--ink`, `Appearance` is in
  the `SettingsRoutes` chunk and the date chips are in `TransactionForm` — each
  code-split separately, so an entry-chunk grep proves none of them
- `/`, `/summary`, `/settings` all 200

### Not done (manual follow-up)

- **Only the login screen was seen in dark.** Everything else is behind auth, so
  Month, Goals, Goal detail, Ledger, the Log sheet, Worth, Settings, modals and
  toasts are **unverified in dark**. The CSS-variable approach makes a screen
  *adapt*; it does not make it *correct*. Expect to find low-contrast spots —
  likeliest in `CategoryBreakdownChart` (hex `#f43f5e`), `GoalCard`'s arbitrary
  `bg-[#F6E2E6]`, and the `COLOR_PALETTES` chips in `constants.js`, which are
  DB-persisted and were deliberately left alone. TC-529…TC-536 are `not-run`
- **"Daily suggestions"** is still not built — it would gate a deferred feature
- Still open: the Overview delta badges' extra month query, unmeasured against
  a live cache

## 2026-09-20 (session 86 — Goal Tracker Mobile redesign, part 2 of 3)

Three more artboards: **1c Goals**, **1d Goal detail**, **1e Ledger**. The
remaining two are deliberately not built — see "Not done" and `decisions.md`.

### Added

- **`GoalsOverviewHeader`** (1c) — percent, saved of target, and
  funded / not-started counts across every goal **in one currency**. The
  artboard's "3 funded" includes a USD goal; blending it into an INR
  percentage would be meaningless, so it is excluded and gets its own block
- **`FundingByMonth`** (1d) — six months of contributions with an average,
  bucketed from the contributions already loaded with the goal
- **`SpentByDayChart`** (1e) — the month's expense shape above the ledger
- **`buildGoalsOverview` / `buildFundingByMonth` / `goalPercent`** in a new
  `src/lib/goalSummary.js`; **`buildSpendByDay` / `dayNet`** appended to
  `monthlySummary.js`. All pure

### Changed

- **Ledger day headers** now carry a signed net, hidden when it is zero
- Goal detail gains the funding chart above Contributions

### Design notes

- **The ledger already grouped by day** (`groups.map(({ date, items })`), so 1e
  needed the chart and the net, not a restructure. Worth checking what exists
  before rebuilding from an artboard
- **Nothing here widens a query.** The ledger chart reads the month already in
  the cache and the funding chart reads contributions already loaded with the
  goal. Unlike the session 85 delta badges, these cost no extra request
- **`buildFundingByMonth` averages over funded months only**, not all six, so a
  goal funded twice in six months reads its real cadence rather than a third of it

### Verified

- **24 assertions** through `vite build --ssr`: 18 on the helpers, 6 render
  cases. Edge cases: no goals, empty funding history, zero spend, transfers
  excluded from day net, USD excluded from the INR aggregate
- The artboard's own figures reproduce exactly — **15% · ₹1,20,000 of ₹7,75,000**
- All 8 changed modules parse-checked with a **non-empty assertion and a
  disk-vs-served staleness check** (both false-pass modes are recorded
  2026-09-07)
- Build green. **Lint adds zero errors**: 5 total, all pre-existing — 4 in
  `TransactionsPage` and the `categoryMap` unused-var in `monthlySummary`, both
  confirmed against HEAD
- Goals tab loads with a clean console (signed out)

### Deployed

- `dpl_3U7UF8ZH4JQUu9KtYkSxTfksz5Db` — `▲ Aliased` to
  `savings-tracker-azure.vercel.app`, `readyState: READY`. Commit `227bdb9`,
  `--scope singhnitin-6610s-projects`
- **Proven live per chunk**, since all three screens are code-split into
  separate bundles: `not started` in `HomePage-*`, `Spent by day` in
  `TransactionsPage-*`, `Funding by month` in `GoalDetailModal-*`. A single
  entry-chunk grep would have proven none of them
- `/`, `/goals`, `/transactions`, `/summary`, `/worth` all 200

### Not done (manual follow-up)

- **1f Log sheet — blocked on a decision, not on effort.** The artboard is a
  single-step sheet; the app's form is a deliberate two-step wizard (F-141,
  session 80). Raised with the user rather than reversed. The existing form
  already does everything the artboard shows, including "To goal" via F-139
- **1g Settings — mostly already done** by F-145 (session 81). What remains is
  **Appearance / dark mode**, which needs a full dark palette and a per-screen
  token audit, and a "Daily suggestions" toggle that would gate a deferred
  feature. Both treated as separate work
- **Nothing verified signed in.** Goals, Goal detail and Ledger all sit behind
  auth, so every figure here was proven against fixtures and by SSR-rendering
  the real components — never against real data. TC-520…TC-527 are `not-run`
- Still open from session 85: the Overview delta badges' second month query has
  not been measured against a live cache

## 2026-09-20 (session 85 — Goal Tracker Mobile redesign, part 1 of 3)

Imported the **Goal Tracker App Redesign** canvas
(`a2ce9821-42c4-41f2-a8bd-7cde6523c259`, file `Goal Tracker Mobile.dc.html`,
8 artboards) via the DesignSync MCP and implemented **two of its seven
in-scope screens**. See `decisions.md` — the navigation is deliberately *not*
adopted, and Insights + Suggestions are deferred.

**Reading the project needed a workaround worth remembering:** it is a
`PROJECT_TYPE_PROJECT`, not `PROJECT_TYPE_DESIGN_SYSTEM`, so `list_projects`
does **not** return it (that method filters to design systems). `get_project`,
`list_files` and `get_file` all work when given the UUID from the canvas URL
directly.

### Added

- **`TodayList`** (artboard 1a) — closes **F-147**, open since session 81.
  Category dot, name, signed amount, and a net figure. Reads only the month
  already in the context cache; **transfers excluded**, since moving money
  between your own accounts would otherwise read as spending
- **`DeltaBadge`** (artboard 1a) — month-over-month change on Spent / Income /
  To goals. Direction-aware: spending more is warm, earning or saving more is
  green, so the colour means "good/bad", not "up/down"
- **`NetWorthComposition`** (artboard 1h) — proportional Assets / Personal /
  Owed band, "Only ₹X is spendable today", and a 6-month spark
- **`buildTodayRows`** / **`percentDelta`** in `monthlySummary.js`;
  **`buildComposition`** / **`snapshotDelta`** in `netWorth.js` — all pure

### Changed

- **Overview balance card** — labels follow the artboards (`In` → `Income`,
  `Savings` → `To goals` in accent), plus the `1 Sep / today / 30` sparkline axis
- **Net worth headline** — gains a `▲ x% vs <month>` badge

### Design notes

- **The Net worth screen needed no new data.** Its "▲ 1.4% vs Aug" and Apr–Sep
  spark come straight from `net_worth_snapshots`, built in session 83. The
  design and the schema happened to agree
- **The Overview deltas did.** There is no monthly aggregate to read last
  month's totals from, so they cost a second month-scoped query. Bounded and
  indexed, and gated on `!initialLoading` so it stays off the first-paint path
  — but it *is* an extra request on the screen F-135/F-136 were spent
  optimising. If that proves costly, dropping the badges leaves the rest intact
- **Deltas return `null`, not `0`, when there is no baseline** — so a first-ever
  month shows no badge rather than a meaningless "▲ 0%" or "▲ ∞". Same for
  `snapshotDelta` with fewer than two snapshots

### Verified

- All 8 changed modules transform through the dev server, asserted **non-empty**
  and checked against disk for staleness (both failure modes are recorded in
  `error-history.md` 2026-09-07)
- **34 assertions passed** through `vite build --ssr`: 12 on the Today/delta
  helpers, 10 on the composition helpers, 12 render cases. The artboards' own
  numbers reproduce exactly — **18%**, **67%**, **1.4%**
- Edge cases covered: no baseline, zero delta, empty Today list, single
  snapshot, empty composition, transfers, other currencies, other days
- Declaration order checked across `SummarySection` (47 → 59 → 64 → 119 → 142 →
  164 → 183 → use at 353+). No TDZ
- Build green; **lint adds zero errors** — `monthlySummary.js` has one
  pre-existing `categoryMap` unused-var on HEAD, confirmed by linting the
  committed copy
- App boots with a clean console

### Deployed

- `dpl_CvYQzoDSKK77RGQijtMuK5s7tycj` — `▲ Aliased` to
  `savings-tracker-azure.vercel.app`, `readyState: READY`. Commit `cca798e`,
  deployed with `--scope singhnitin-6610s-projects`
- **Confirmed live per screen, not just "deploy ok":** the deployed
  `AuthenticatedRoutes` chunk contains `To goals` and `Today` (Overview), and
  the lazy `NetWorthPage` chunk contains `spendable today`, `Personal` and
  `Owed` (composition band). Checking only the entry chunk would have missed
  the Worth screen entirely, since it is code-split
- `/`, `/summary`, `/worth`, `/transactions` all 200 through the SPA rewrite

### Not done (manual follow-up)

- **Five of the seven in-scope screens remain**: 1c Goals, 1d Goal detail,
  1e Ledger, 1f Log sheet, 1g Settings
- **1b Insights and Suggestions are deferred by decision**, not forgotten
- **Nothing verified signed in.** Agent testing stops at the login page, so the
  Today list, the delta badges and the composition bar were proven against
  fixtures and by SSR-rendering the real components — never against real data on
  a real screen. In particular the second month query has **not** been observed
  against a live cache, so its effect on Month-tab first paint is reasoned, not
  measured

## 2026-09-20 (session 84 — bottom quick-nav bar)

Navigation returns to the bottom edge on mobile, **alongside** the top
segmented control rather than replacing it. See `decisions.md` — this partially
reverses the 2026-09-05 decision, by request.

### Added

- **`BottomNav` rewritten and remounted.** It had been dead code since session
  81 (nothing imported it) and was stale twice over: four tabs with no
  `/worth`, and pre-redesign slate/brand styling. Now paper-and-ink:
  **Month · Worth · ( + ) · Ledger**, icon over a 10px label, `z-40`,
  `aria-label="Quick navigation"` (deliberately *not* `"Main navigation"`,
  which `SegmentedTabs` already uses — two identical labels is a screen-reader
  duplicate)
- **Centre + button** — navigates to `/transactions?new=1`

### Changed

- **`.app-main` reserves `4.5rem` again** — restoring the exact line session 81
  removed. Without it the last row of every scrolled list hides behind the bar
- **Toasts lifted** to clear the bar (they sit at `z-[70]`, *above* it)
- **`TransactionsPage`** — Ledger FAB removed; form openness now **derived**
  (`formOpen || addFromUrl`) and `closeForm` clears the param

### Fixed

- **The Ledger FAB's stacking bug, by deleting it.** It rendered at `z-[60]` —
  above the `z-50` modal overlay — and was not gated on `formOpen`, so it
  floated over the open transaction sheet
- **`bottomNavHidden` reconnected.** Five modals (`GoalForm`, `TransactionForm`,
  `RecurringTransactionForm`, `CategoryTransactionsModal`, `HoldingForm`) have
  been passing `hideBottomNav` into a no-op since session 81 — five producers,
  zero consumers. Remounting the bar makes all five work with no new code

### Design notes

- **`4.5rem` is a contract.** `InstallPrompt` and `.app-main` both offset by it;
  those offsets were vestigial and floating above empty space. The bar is
  exactly `h-[4.5rem]`, which makes them correct again with no edit. Changing
  the bar's height silently mispositions both
- **The + is not dead-centre** — three destinations in four equal slots put it
  at 62.5% width (measured: centre at 234px of 375). Accepted; adding a fourth
  destination would make it symmetrical, a one-line change to the array
- **Why derive, not sync.** Calling `openAddForm()` inside an effect that
  watches the param tripped `react-hooks/set-state-in-effect` and cost a
  cascading render. Deriving from `searchParams` needs no effect

### Verified

- All five changed modules transform through vite; build green in ~500ms
- **Bar measured in a real DOM at 375px:** four equal 93.75px columns, grid
  height exactly **72px**, flush to the viewport bottom, `z-index: 40`, active
  state correctly highlighting Worth on `/worth`, + button 48×48 with its
  aria-label, nothing wrapping
- **Auto-hide round-trips:** visible (top 739) → modal open, fully off-screen
  (top 812, `translate-y-full`, `pointer-events: none`, `aria-hidden="true"`) →
  closed, visible again (739). An earlier reading that looked stuck was the
  200ms transition caught mid-flight, confirmed by re-probing with a settle
- Both CSS changes confirmed present in the compiled `dist` output
- **Lint: no new errors.** `TransactionsPage` has 4 pre-existing
  `set-state-in-effect` / memoization errors on HEAD; the count is still 4 after
  this change. `BottomNav`, `AppShell` and `ToastContext` are clean
- Login page correctly shows **no** bar (it lives inside `AppShell`)

### Deployed

- `dpl_GpLgHbHyVddSdehR9Z5KGKzgYEQC` — `▲ Aliased` to
  `savings-tracker-azure.vercel.app`, `readyState: READY`, target production.
  Commit `4f80c99`. Deployed with **`--scope singhnitin-6610s-projects`**; the
  bare command still fails with a misleading `"Not authorized"`
- **Confirmed the bar is actually live**, not just that the deploy succeeded:
  production serves `assets/AuthenticatedRoutes-CaNyKwre.js`, and that chunk
  contains the bar's `aria-label="Quick navigation"`. It also contains exactly
  **one** `shadow-fab` reference — the bar's centre + — which is positive
  evidence the Ledger FAB is gone rather than duplicated
- `/`, `/worth`, `/transactions`, `/settings`, `/goals` all return 200 through
  the `vercel.json` SPA rewrite

### Not done (manual follow-up)

- **Nothing was verified signed in.** Agent testing stops at the login page, so
  the bar was proven by rendering it directly in the browser DOM, not in the
  running app. Untested in situ: the bar on real authenticated tabs, the +
  actually opening the form from another tab, `?new=1` being stripped, toasts
  clearing the bar, the install banner sitting on top of it, and whether five
  top pills plus a bottom bar feel too tight at 375px. TC-496…TC-502 are
  `not-run`
- **iOS Safari unverified** — `useBodyScrollLock` sets `body { position: fixed }`;
  a viewport-fixed bar should be unaffected, but that is reasoning, not a test

## 2026-06-14

### Added

- React + Vite project (`savings-tracker`) with JavaScript template
- Tailwind CSS v3 (`tailwind.config.js`, `postcss.config.js`, `@tailwind` in `index.css`)
- Dependencies: `@supabase/supabase-js`, `react-router-dom`, `lucide-react`, `date-fns`
- `src/lib/supabase.js` — Supabase client from env vars
- Folder scaffold: `src/components`, `src/pages`, `src/hooks`, `src/lib`
- `.env` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` placeholders
- SQL schema for `goals` and `contributions` tables (RLS + indexes)
- `project-memory/` documentation folder

### Verified

- `npm run dev` — Vite ready at `http://localhost:5173/`

---

## 2026-06-14 (session 2)

### Added

- Supabase data layer: `goals.js`, `contributions.js`, `useGoals` hook
- `GoalForm` — create/edit modal with validation
- `GoalCard` — progress, on-track badge, required monthly, contribution list
- `Dashboard` page at `/` — summary, FAB, grid, skeleton, empty state
- `AddMoneyModal` + `Celebration` on goal completion
- Toast system (`ToastContext`, `Toast.jsx`)
- PWA: `manifest.webmanifest`, meta tags
- Theme polish: shared Tailwind classes, brand palette, 44px targets
- `dev.cmd` / `build.cmd` for Windows PowerShell execution policy workaround

### Changed

- `GoalForm`: chip selectors for currency, priority, category, color; removed starting balance
- `formatCurrency(amount, currency)` — INR default, USD support
- `goals` schema extension: `currency`, `color` (`supabase/add_currency_color.sql`)
- `src/lib/constants.js` — currencies, categories, color palettes

### Verified

- `npm run lint` and `npm run build` pass (use `npm.cmd` on Windows if PS blocks scripts)

---

## 2026-06-14 (session 3 — deployment)

### Added

- `vercel.json` — SPA rewrite to `/index.html` for client-side routing
- `.env.example` — placeholder env vars for contributors (real keys stay in local `.env`)
- `.vercel` in `.gitignore` — local Vercel link metadata not committed
- Git repo initialized in `savings-tracker` (2 commits on `master`)

### Changed

- `.gitignore` — `.env` and `.env.*` ignored; `!.env.example` allowed

### Deployed

- Vercel project linked: `singhnitin-6610s-projects/savings-tracker`
- Supabase env vars set on Vercel for **production** and **development**
- Production URL: [https://savings-tracker-azure.vercel.app](https://savings-tracker-azure.vercel.app)
- Vercel build: `npm run build` → `dist` (succeeded on iad1)

### Not done (manual follow-up)

- GitHub remote not configured (`gh` CLI unavailable; no `git remote`)
- Preview env vars on Vercel need Git branch context once repo is connected
- Connect GitHub in Vercel dashboard for auto-deploy on push

### Verified

- `npm run build` passes locally (Vite 8, ~870ms)
- Production site loads at `savings-tracker-azure.vercel.app`

---

## 2026-06-14 (session 4 — UI polish)

### Changed

- `GoalCard`: edit/delete are icon-only; delete styled red; removed redundant Saved/Remaining stat boxes
- `GoalCard`: on-track badge moved next to priority chip in header
- `GoalCard`: card click opens `GoalDetailModal`; action buttons use `stopPropagation`
- `src/lib/goalDisplay.js` — shared date/status helpers for card + modal

### Added

- `GoalDetailModal` — full goal details, contributions list, actions (add/edit/delete)

---

## 2026-06-14 (session 5 — export / import)

### Added

- `src/lib/backup.js` — JSON export, parse/validate, import (merge or replace)
- `ImportBackupModal` — file picker, import mode, summary preview
- Dashboard header: Download / Upload icons; empty-state Import backup button
- `deleteAllGoals()` in `goals.js` for replace-mode import

---

## 2026-06-14 (session 6 — Vercel redeploy)

### Deployed

- Production redeploy with UI + backup features (`npx vercel --prod`)
- Alias unchanged: [savings-tracker-azure.vercel.app](https://savings-tracker-azure.vercel.app)

### Noted

- Production showed empty goals for new browsers — expected with pre-auth `device_id` scoping (see session 7)

---

## 2026-06-14 (session 7 — Supabase Auth)

### Added

- `supabase/add_auth.sql` — `user_id` columns, authenticated RLS, `claim_device_data()` RPC
- `src/lib/auth.js` — sign in/up/out, `requireUserId()`, device data claim
- `AuthContext` / `useAuth` — session state via `supabase.auth.onAuthStateChange`
- `LoginPage` — email/password sign in and sign up tabs
- Sign out button (LogOut icon) in Dashboard header

### Changed

- `goals.js` / `contributions.js` — filter and insert by `user_id` (not `device_id`)
- `useGoals({ enabled })` — only fetches when user is signed in
- `App.jsx` — `AuthProvider` gates routes; unauthenticated users see `LoginPage`
- `schema.sql` — fresh installs include auth model
- `backup.js` — import writes `user_id` for signed-in user
- `ImportBackupModal` copy — refers to account, not browser

### Superseded (still in git history)

- Anonymous-only access and permissive anon RLS — replaced after `add_auth.sql` is applied

### Manual setup required

1. Run `supabase/add_auth.sql` in Supabase SQL editor
2. Enable **Authentication → Providers → Email**
3. Redeploy: `npx vercel --prod` (auth UI not yet confirmed deployed in this session)

### Verified

- `npm run lint` and `npm run build` pass after auth changes

---

## 2026-06-14 (session 8 — Google sign-in)

### Added

- `signInWithGoogle()` in `src/lib/auth.js` — `supabase.auth.signInWithOAuth({ provider: 'google' })`
- **Continue with Google** button on `LoginPage` (above email form, with divider)
- `signInGoogle` exposed via `AuthContext` / `useAuth`
- `claimNotice` in `AuthContext` — toast when pre-auth goals linked after any `SIGNED_IN` (incl. OAuth redirect)
- `App.jsx` — shows claim toast via `useToast` when `claimNotice > 0`

### Changed

- `AuthContext` — `claimDeviceData()` runs on `SIGNED_IN` event (covers Google redirect return, not only email submit)
- Email `signIn` / `signUp` no longer return claimed count inline; claim handled centrally on `SIGNED_IN`
- `add_auth.sql` header comments — Google provider + redirect URL setup notes

### Manual setup required

1. Supabase → **Authentication → Providers → Google** → Enable
2. Google Cloud Console → OAuth client (Web) → redirect URI from Supabase
3. Add redirect URLs in Supabase URL Configuration (localhost + Vercel)
4. Redeploy: `npx vercel --prod` (Google UI not confirmed on production yet)

### Verified

- `npm run lint` passes after Google auth changes

---

## 2026-06-14 (session 9 — overall progress pie chart)

### Added

- `ProgressPieChart.jsx` — SVG donut chart in Dashboard overall progress section
- `src/lib/goalDisplay.js` — shared display helpers (if not already noted)

### Changed

- Dashboard overall progress — pie chart replaces or augments prior summary layout

### Deployed

- Production via `npx vercel --prod` (pie chart live on alias)

---

## 2026-06-14 (session 10 — mobile sync diagnostics)

### Added

- `src/lib/account.js` — `getSignInMethod()`, `getAccountLabel()` (email + provider)
- `supabase/fix_contribution_select_rls.sql` — SELECT contributions via goal ownership when `contribution.user_id` missing
- `authReady` in `AuthContext` — goals fetch waits until session + `claimDeviceData()` complete
- Dashboard header — “Signed in as {email} · {Google|Email}”
- Empty state — sync troubleshooting copy (same account, export/import fallback)
- Explicit Supabase client auth options: `persistSession`, `autoRefreshToken`, `detectSessionInUrl`

### Changed

- `useGoals({ enabled: Boolean(user) && authReady })` — avoids race on mobile OAuth return
- `AuthContext` — serialized `establishSession()`; claim on initial `getSession` and `SIGNED_IN`
- Dashboard `useEffect` — refetch when `claimNotice > 0`

### Noted (user troubleshooting)

- Google vs email = separate Supabase users even with same email
- Pre-auth goals only link via `claim_device_data` on the browser that created them
- Desktop must sign in once to attach orphan goals before mobile sync works

### Verified

- `npm run build` passes

---

## 2026-06-14 (session 11 — Vercel production deploy)

### Deployed

- `npx vercel --prod` from `savings-tracker/`
- Deployment: `dpl_Ggv36XGF4mPPvb9JDSCyBchWqCgP`
- Inspect: https://vercel.com/singhnitin-6610s-projects/savings-tracker/Ggv36XGF4mPPvb9JDSCyBchWqCgP
- Production alias unchanged: [savings-tracker-azure.vercel.app](https://savings-tracker-azure.vercel.app)
- Includes: pie chart, mobile sync fixes, Google auth, export/import

---

## 2026-06-14 (session 12 — Phase 2 finance)

### Added

- `supabase/phase2_finance.sql` — `user_profiles`, `accounts`, `categories`, `transactions`, RLS, `get_account_balances()`, `create_transfer()`
- Bottom navigation: Goals · Activity · Summary · Settings (`AppShell`, `BottomNav`, routes)
- `TransactionsPage` — expense/income/transfer list with month filter + FAB
- `SummaryPage` — income, expenses, net, savings rate, category breakdown, account balances
- `SettingsPage` — account info, preferences, bank accounts, spending categories, backup, sign out
- Data layer: `profile.js`, `accounts.js`, `categories.js`, `transactions.js`, `monthlySummary.js` + hooks
- Backup v2 — exports/imports goals + finance data; v1 import still supported

### Changed

- `App.jsx` — authenticated routes under `AppShell`; `/` redirects to `/goals`
- `Dashboard.jsx` — slim header via `PageHeader`; export/import/sign-out moved to Settings
- `backup.js` — `BACKUP_VERSION = 2`, `fetchFullBackupData()`, finance import on replace/merge

### Manual setup required

1. Run `supabase/phase2_finance.sql` in Supabase SQL Editor (after `add_auth.sql`)

### Verified

- `npm run lint` and `npm run build` pass

### Deployed

- `npx vercel --prod` — deployment `dpl_8wdpUKN1mdGTHur37Kxc9iCq1F1A`
- [savings-tracker-azure.vercel.app](https://savings-tracker-azure.vercel.app)

---

## 2026-06-14 (session 13 — smooth tab rendering)

### Added

- `src/context/AppDataContext.jsx` + `app-data-context.js` — shared cache for profile, accounts, categories, goals; transaction cache keyed by month/type/account
- `src/components/PersistentTabs.jsx` — Goals / Activity / Settings stay mounted; toggle via `hidden` + `inert`
- Stale-while-revalidate: `loading` only when cache empty; background `refreshing` keeps prior UI visible

### Changed

- All finance hooks (`useGoals`, `useProfile`, `useAccounts`, `useCategories`, `useTransactions`) — thin wrappers over `AppDataContext`
- `App.jsx` — `AppDataProvider` inside `AuthProvider`; `initialLoading` gates cold start only
- `AuthContext.jsx` — split `initialLoading` vs session refresh; `SIGNED_IN` no longer full-page blocks
- `AppShell.jsx` — `PersistentTabs` replaces `<Outlet />`
- `SummarySection.jsx` — receives `profile` prop; skeleton only on first load
- `TransactionsPage.jsx` — URL `?month=YYYY-MM` sync; single `useCategories` read
- `GoalCard.jsx`, `TransactionRow.jsx` — `React.memo`

### Verified

- `npm run build` passes

### Deployed

- `npx vercel --prod` — `dpl_859p1N6QEu7i6TLV4CJKWRL6ztxw`

---

## 2026-06-14 (session 14 — privacy, balances, mobile FABs)

### Removed

- All financial/email masking — deleted `RevealableMoney.jsx`; amounts and email always visible
- `maskFinancialAmount`, `maskFinancialPercent` (`format.js`); `maskEmail` (`account.js`)

### Changed

- `AccountCard`, `TransactionRow`, `SummarySection`, `CategoryBreakdownChart`, `UserAccountInfo` — plain `formatMoney()` / full email
- `AppDataContext` — `refreshAccounts()` after transaction create/update/delete (balances update in Goals summary)
- `InstallPrompt.jsx` — `pointer-events-none` on full-width wrapper; `pointer-events-auto` on card only
- `Dashboard.jsx`, `TransactionsPage.jsx` — FABs only when `isTabActive`; `z-[60]`; `touch-manipulation`
- `PersistentTabs.jsx` — pass `isTabActive`; modals mount only on active tab

### Fixed

- Mobile: Add goal / Add transaction FAB taps blocked by install prompt overlay and inactive tab layers

---

## 2026-06-14 (session 15 — rupee icon)

### Added

- `src/components/icons/rupeeMark.jsx` — shared ₹ glyph (filled style)
- `public/icon-source.svg`, `public/favicon.svg` — brand purple rounded square + white rupee
- `npm run generate-icons` — PNGs from `icon-source.svg` (`icon-192.png`, `icon-512.png`, `apple-touch-icon.png`)

### Changed

- `RupeeIcon.jsx` — uses same glyph as app icon (not lucide stroke)
- `BottomNav` Activity tab — `RupeeIcon` (unchanged route, updated art)

---

## 2026-06-14 (session 16 — categories perf + summary chart)

### Changed

- `categories.js` — `ensureCategories()` seeds only if empty; `pruneDuplicateCategories()` exported, not run on every refresh
- `AppDataContext` bootstrap — parallel fetch; prune once in background after first `getCategories()`
- `refreshCategories()` — single `getCategories()` (no `ensureCategories` + prune)
- `SettingsPage.jsx` — all categories from cache; expense/income tab filters client-side; skeleton only on first load
- `CategoryBreakdownChart.jsx` — horizontal stacked bar + per-category horizontal bars (pie/donut removed)
- `monthlySummary.js` — group by `categoryDedupeKey`; prefer embedded `tx.category` from join; exclude transfers from currency detection

### Fixed

- Settings categories section slow (redundant prune + double fetch on every refresh)
- Summary category bifurcation wrong when duplicate category IDs or missing map entries

### Verified

- `npm run build` passes

### Deployed (follow-up)

- `npx vercel --prod` — `dpl_9G76wuEeYGzRS8YUTSJeZ4vpkBEt` (bundle: sessions 13–16)

---

## 2026-06-14 (session 17 — mobile modal scroll lock)

### Added

- `src/hooks/useBodyScrollLock.js` — `position: fixed` body lock, ref-count for nested modals, `touchmove` prevention outside panel
- `src/hooks/useModalEscape.js` — Escape key closes open modal
- `src/components/ModalShell.jsx` — shared overlay/backdrop, scroll lock, escape handler
- `index.css` — `.modal-panel`, `.modal-scroll` (`overscroll-contain`)

### Changed

- `TransactionForm`, `AccountForm`, `GoalForm`, `GoalDetailModal`, `AddMoneyModal`, `ImportBackupModal` — use `ModalShell`; panel `overflow-hidden`, scroll only in `data-modal-scroll` region
- Transaction/Account forms restructured: fixed header/footer, scrollable body

### Fixed

- Mobile: background page scrolls when tapping modal CTAs (e.g. Add transaction Save) — touch propagated to page behind overlay

### Verified

- `npm run build` passes

### Deployed

- `npx vercel --prod --yes` — `dpl_GmRJxcUV5vnoNf7NtXjM1Gegzz3c`
- [savings-tracker-azure.vercel.app](https://savings-tracker-azure.vercel.app)

---

## 2026-06-14 (session 18 — Settings UI polish)

### Changed

- `SettingsPage.jsx` — Default currency / Month starts on: single-line rows with icons; currency toggles use ₹ / $ icon buttons
- `UserAccountInfo.jsx` — email only (Sign-in method row removed)
- `CategoryManager.jsx` — categories as colored chips; Expense/Income tab padding increased

---

## 2026-06-14 (session 19 — bottom nav autohide in modals)

### Added

- `ShellChromeContext.jsx`, `shell-chrome-context.js`, `useShellChrome.js`, `useBottomNavAutoHide.js`

### Changed

- `ModalShell.jsx` — `hideBottomNav` prop; slides nav away during goal/transaction forms
- `GoalForm.jsx`, `TransactionForm.jsx` — pass `hideBottomNav`
- `BottomNav.jsx` — `translate-y-full` + `pointer-events-none` when hidden
- `AppShell.jsx` — wraps `ShellChromeProvider`

### Deployed

- `npx vercel --prod --yes` — `dpl_9cMTc1xvgNFSTP9JHS65KiK2JH1w`

---

## 2026-06-14 (session 20 — unified Lucide rupee icon)

### Changed

- `RupeeIcon.jsx` — Lucide `IndianRupee` stroke (matches `$` / `DollarSign` style in Settings)
- `public/icon-source.svg`, `public/favicon.svg` — Lucide ₹ strokes on brand purple (replaces custom filled glyph)
- Regenerated PWA PNGs via `npm run generate-icons`

### Removed

- `src/components/icons/rupeeMark.jsx` — obsolete custom glyph

### Deployed

- Included in `dpl_9cMTc1xvgNFSTP9JHS65KiK2JH1w` and follow-up `dpl_7dAcpAxeSrYu56Qm8vL23NXrxjzP`

---

## 2026-06-14 (session 21 — summary Net + PWA cold start)

### Changed

- `monthlySummary.js` — **Net** = account balances + income − expenses (per currency); `balances` field added
- `SummarySection.jsx` — passes `activeAccounts` into summary; empty state when no activity unless balances exist
- `App.jsx` — top-level `/` and `/summary` redirects; `AppShell` on `/*` (fixes nested `<Navigate>` without `<Outlet />`)
- `PersistentTabs.jsx` — fallback active tab to `/goals` + redirect unknown paths

### Fixed

- PWA standalone: app opened with bottom nav only until tapping a tab (pathname `/` did not match any tab)

---

## 2026-06-14 (session 22 — income transaction → goal)

### Added

- `src/lib/transactionGoal.js` — build goal contribution from transaction (FX conversion via `exchangeRate.js`)

### Changed

- `TransactionForm.jsx` — optional **Add to goal** chips on new **income** transactions
- `TransactionsPage.jsx` — after `createTransaction`, optionally `addContribution` with converted amount/note

---

## 2026-06-14 (session 23 — savings category)

### Added

- `supabase/add_category_is_savings.sql` — `categories.is_savings boolean NOT NULL DEFAULT false`

### Changed

- `CategoryManager.jsx` — **Savings category** checkbox when adding expense categories; **Savings** badge on chips
- `categories.js` — persist `is_savings` on create (expense only)
- `monthlySummary.js` — exclude `is_savings` expenses from spending totals and breakdown chart
- `transactions.js` — embed `is_savings` in category join
- `backup.js` — export/import `is_savings`

### Manual setup required

1. Run `supabase/add_category_is_savings.sql` in Supabase SQL Editor

### Verified

- `npm run build` passes (local; sessions 21–23 not yet deployed)

---

## 2026-06-14 (session 24 — Net = balances + one-time offset)

### Changed

- `monthlySummary.js` — **Net** = account `balances` only (not `balances + income − expenses`)
- `monthlySummary.js` — **Savings** = savings-category expenses + goal contributions in month; **savings rate** = savings ÷ income
- `SummarySection.jsx` — one-time INR ₹15,000 exclusion from Net on first summary view with real data per user (`localStorage` key `savings-lite-net-offset-15000-{userId}`); applies after load (not during empty/loading state)

### Superseded

- Session 21 formula: `net = balances + income − expenses` — replaced by Net = balances (session 24)

### Deployed

- `npx vercel --prod --yes` — `dpl_48F1c9qrJvjbAKDimti8vA2WqvbG` (Net = balances fix)
- [savings-tracker-azure.vercel.app](https://savings-tracker-azure.vercel.app)

### Verified

- `npm run build` passes

---

## 2026-06-14 (session 25 — expense transaction → goal)

### Changed

- `TransactionForm.jsx` — optional **Add to goal** chips on new **expense** transactions (same UI as income); `goal_id` preserved when switching expense ↔ income
- `transactionGoal.js` — contribution note labels `From expense transaction` / `From income transaction`
- `TransactionsPage.jsx` — passes `transactionType: data.type` to `buildGoalContributionFromTransaction`

### Noted

- Expense with selected goal: ledger expense + separate goal contribution (same pattern as income; no transaction FK)

### Verified

- `npm run build` passes (local; session 25 not yet deployed)

---

## 2026-06-14 (session 23 follow-up — savings migration applied)

### Applied (Supabase production)

- `supabase/add_category_is_savings.sql` on project `qmdkituqyogwtadderck`

---

## 2026-06-14 (session 26 — Net offset synced to profile)

### Added

- `supabase/add_net_balance_adjustment.sql` — `user_profiles.net_balance_adjustment_inr`
- Net offset moved from `localStorage` to profile so web + PWA show same Net

### Changed

- `monthlySummary.js` — `getNetBalanceAdjustment`, profile-backed offset; legacy localStorage migration
- `SummarySection.jsx` — `saveProfile` on first offset apply

### Applied (Supabase production)

- `add_net_balance_adjustment` migration on `qmdkituqyogwtadderck`

### Deployed

- `dpl_2tnWRr47czMcA4FuPmkNLAgGnrvA` (expense→goal bundle)

---

## 2026-06-14 (session 27 — PWA white screen)

### Fixed

- `SummarySection.jsx` — restored missing `useState` import (runtime crash on Goals tab → blank PWA)

### Deployed

- `dpl_4561DtfyVqRpxwRxn3SoeWgerzon`

---

## 2026-06-14 (session 28 — summary goals separate + Net formula)

### Changed

- `SummarySection.jsx` — separate **Savings** (categories) and **Goals** columns; **Goals this month** list
- `monthlySummary.js` — `byGoalSavings` per-goal breakdown; Net = `balances − expenses` (later superseded)

### Deployed

- `dpl_8k3xCQRZSM41LdHPWR4ZQt1aCjRq`

---

## 2026-06-14 (session 29 — remove one-time ₹15k Net offset)

### Removed

- All one-time Net offset logic (`NET_ONE_TIME_BALANCE_EXCLUSION`, localStorage helpers, profile sync in `SummarySection`)
- “₹15,000 excluded from balance” UI hint
- `net_balance_adjustment_inr` from backup export/import

### Deployed

- `dpl_3QkEXL59MChC2sfosB4GLvxugHjB`

---

## 2026-06-14 (session 30 — Total balance matches Settings)

### Fixed

- `monthlySummary.js` — Net/Total = sum of account balances only (was `balances − monthly expenses`, which double-counted expenses already in ledger balances)

### Changed

- `SummarySection.jsx` — label **Total balance** (replaces **Net**); displays `summary.balances`

### Deployed

- `dpl_5J4c9T2DgLnJkAugQg5RkgoY4wek`, `dpl_BM52w36dun6wQFhezYNoQJhwz4yY` (label)

---

## 2026-06-14 (session 31 — remove savings rate from summary)

### Removed

- **Savings rate** column from monthly summary grid (`lg:grid-cols-5`)

### Deployed

- `dpl_J8AYJzLDifXG1a5i8CVhrMQ72BZT` — latest production

---

## 2026-06-16 (session 32 — spending by category bar charts)

### Changed

- `CategoryBreakdownChart.jsx` — rewritten as **vertical bar charts**: per-category bars scaled to the top spender, compact amount labels above bars, category names below, light grid lines, horizontal scroll for many categories; legend list (amount + %) retained below
- Uses `formatCurrencyCompact` for bar labels; `formatMoney` for legend/title

### Deployed

- `npx vercel --prod --yes` — `dpl_4bydxU1xLQW6ph2pFbBTN2qWj3Fm` (latest production)

### Verified

- `npm run build` passes

---

## 2026-06-16 (session 33 — feature direction; budgets deferred)

### Decisions (no code change)

- Brainstormed next features (recurring transactions, category budgets, trend chart, goal forecasting, dark mode, insights, etc.)
- **Category budgets deferred** — user declined for now; plan drafted then set aside (`.cursor/plans/category_budgets_*.plan.md`)
- No feature selected for implementation yet

---

## 2026-06-16 (session 34 — category budgets)

> Reverses session 33 deferral — user chose to implement the drafted plan.

### Added

- `supabase/add_category_budget.sql` — `categories.monthly_budget numeric NOT NULL DEFAULT 0 CHECK (>= 0)` (**applied** on prod Supabase `qmdkituqyogwtadderck`)
- `src/components/BudgetManager.jsx` — per-expense-category monthly budget editor (deduped expense cats, excludes `is_savings`); Save calls `updateCategory`
- Settings **Budgets** section (after Categories) rendering `BudgetManager`

### Changed

- `categories.js` — `createCategory` persists `monthly_budget` (expense only; clamped ≥ 0)
- `monthlySummary.js` — `buildMonthlySummary` builds `expenseBudgets` map by `categoryDedupeKey`, attaches `budget` to each `byExpenseCategory` item, returns `expenseBudgetTotal`
- `CategoryBreakdownChart.jsx` — dashed budget target line per bar; bar turns rose when over budget; legend shows `spent / budget` + "over by X" tag; header shows total spent / total budget
- `SummarySection.jsx` — passes `budgetTotal={summary.expenseBudgetTotal}` to chart
- `backup.js` — export/import `monthly_budget`

### Notes

- Budgets are a plain number compared within each currency group (single-currency INR is the common case)
- Categories with a budget but no spending don't render a bar, but count in `expenseBudgetTotal`

### Deployed

- `npx vercel --prod --yes` — `dpl_6Ha3rUxhexj1KefwAZLsNLMpuvt3` (latest production)

### Verified

- `npm run build` passes

---

## 2026-06-16 (session 35 — production redeploy)

### Deployed

- `npx vercel --prod --yes` — `dpl_5omZmdhEkxa43YcojQAsjGs3oX2R` (latest production; no code changes since session 34)

### Verified

- `npm run build` passes locally and on Vercel (iad1)

---

## 2026-06-16 (session 36 — production redeploy)

### Deployed

- `npx vercel --prod --yes` — `dpl_H3ZAQPpHAcUPAv8RN2VbZfBnKWp5` (latest production; no code changes since session 35)

### Verified

- `npm run build` passes locally and on Vercel (iad1)

---

## 2026-06-16 (session 37 — summary default currency only)

### Changed

- `monthlySummary.js` — `groupSummariesByCurrency` accepts `preferredCurrency`; when set, returns a single summary for that currency only (no multi-currency blocks)
- `SummarySection.jsx` — uses `profile.default_currency ?? 'INR'` as `preferredCurrency`; **Balances** list under summary filtered to same currency

### Noted

- USD (or other) goals/accounts still work in Goals, Activity, and Settings; only the Goals-tab monthly summary + balance list are scoped to default currency

### Deployed

- `npx vercel --prod --yes` — `dpl_3vXo8iDvn63rboSRJ5ZLwWY5DMrT` (latest production)

### Verified

- `npm run build` passes locally and on Vercel (iad1)

---

## 2026-06-16 (session 38 — goal save / load fix)

### Bug

- Saving or editing a goal (reported on **IND Money** goal) showed **Failed to load goals** and the UI did not update — save often succeeded in Supabase but post-mutation refresh failed

### Root cause

- `getGoalsWithContributions` used nested `contributions(*)` embed; production contributions RLS only allowed `user_id = auth.uid()` while 4/6 contributions had null `user_id` (pre-auth orphans)
- `fix_contribution_select_rls.sql` existed but was **never applied** on prod
- `runGoalsMutation` treated refresh failure as mutation failure even when create/update/add already succeeded

### Changed

- `goals.js` — fetch goals and contributions in two queries, merge client-side (avoids fragile nested embed)
- `AppDataContext.jsx` — optimistic goal cache merge on create/update/delete/contribution mutations; refresh failure no longer fails the user action
- `errors.js` — include Supabase `details`/`hint` in thrown messages
- `supabase/fix_contribution_rls_and_backfill.sql` — backfill `contributions.user_id` from parent goal + apply goal-ownership SELECT policy

### Database (prod Supabase)

- Migration `fix_contribution_rls_and_backfill` applied on `qmdkituqyogwtadderck`

### Deployed

- `npx vercel --prod --yes` — `dpl_8bxRorY2gXGbBSMfTmLWeFX9rtwe` (latest production)

### Verified

- `npm run build` passes locally and on Vercel (iad1)

---

## 2026-06-16 (session 39 — edit transaction tab + tx→goal)

### Bugs

- Tapping **Edit** on Activity tab jumped to **Goals** tab with no edit modal (modal lived inside `display:none` inactive tab; `TransactionForm` gated on `isTabActive`)
- **IND Money** (USD goal) did not show money after adding an INR transaction with goal selected — FX fetch could fail on mobile/PWA; contribution refresh could wipe optimistic update

### Changed

- `ModalShell.jsx` — portal modals to `document.body` (not clipped by inactive tab)
- `PersistentTabs.jsx` — inactive tabs use off-screen visibility instead of `hidden` (`display:none`)
- `TransactionsPage.jsx` — keep form mounted when `formOpen`; force `/transactions` route while form open; clearer goal-contribution errors
- `exchangeRate.js` — INR↔USD fallback rates when Frankfurter unreachable
- `transactionGoal.js` / `contributions.js` — reject zero/invalid converted amounts
- `AppDataContext.jsx` — `preserveContributionsOnRefresh` so refresh does not drop contributions

### Deployed

- `npx vercel --prod --yes` — `dpl_4CxBcnXQ1yK6bfznUpV6DrBCFxu2` (latest production)

### Verified

- `npm run build` passes locally and on Vercel (iad1)

---

## 2026-06-16 (session 40 — desktop-first responsive redesign)

### Changed

- **Shell:** `SidebarNav.jsx` (lg+ left nav); `AppShell` flex layout; `BottomNav` mobile-only (`lg:hidden`); `.app-shell` / `.app-main` / `.page-container` utilities; `max-w-content` (90rem)
- **Goals:** two-column layout — sticky `SummarySection` left, goals grid right; header **New goal** button on lg+; FAB mobile-only
- **Activity:** xl sidebar for month + filters; table-style `TransactionRow` on lg+; header **Add transaction** on lg+
- **Settings:** two-column section grid; Categories | Budgets side-by-side on xl
- **Overlays:** `ModalShell` bottom-sheet below lg, centered on lg+; toasts top-right on desktop; `InstallPrompt` hidden on lg+
- **Charts / auth:** fluid category bars on desktop; `ProgressPieChart` horizontal on lg; `LoginPage` split branding panel on lg+

### Noted

- Breakpoint: **lg (1024px)** switches mobile shell ↔ desktop shell; mobile/PWA unchanged below lg

### Deployed

- `npx vercel --prod --yes` — `dpl_3bXvRfoZsDjq6FZJRfyFf1eSjYBz` (latest production)

### Verified

- `npm run build` passes locally and on Vercel (iad1)

---

## 2026-06-16 (session 41 — chart overflow + tab flash)

### Fixed

- `CategoryBreakdownChart` — `compact` mode for Goals sidebar; fluid bars with `min-w-0`; scroll contained in card on desktop
- `PersistentTabs` — inactive tabs no longer `h-0`; preserve scroll/layout when switching tabs
- Transaction cache — stale-while-revalidate (`stale` flag); no skeleton flash on tab switch or background refresh
- `useTransactions` — fetch only when cache empty or stale; removed `txCacheVersion` effect dependency

### Deployed

- `npx vercel --prod --yes` — `dpl_G63rco3hVp95zEB9Bscz5MpCiPhh` (latest production)

### Verified

- `npm run build` passes locally and on Vercel (iad1)

---

## 2026-06-16 (session 42 — browser tab / Chrome focus flash)

### Fixed

- `AuthContext` — silent `TOKEN_REFRESHED`; same-user `SIGNED_IN` no longer resets `authReady`
- `AppDataContext` — `clearAll()` only on sign-out (`!user`), not on brief `authReady` dip
- Data hooks — return cached data while user present; fetch still gated on `authReady`

### Deployed

- `npx vercel --prod --yes` — `dpl_D6Jdkdj5bMfYmXLvyPhSSDEVKmeq` (latest production)

### Verified

- `npm run build` passes locally and on Vercel (iad1)

---

## 2026-06-23 (session 43 — finance feature pack)

### Added

- **Net worth tracker** — `src/lib/netWorth.js` reconstructs monthly balance timeline from full ledger + current account balances (no DB migration); `NetWorthCard` + `LineChart` on Activity tab
- **Month-over-month insights** — `src/lib/insights.js` + `InsightCards` (spending/income/savings deltas, biggest category movers, over-budget alerts)
- **Goal forecasting** — `src/lib/forecast.js`; `GoalCard` shows estimated completion date and early/late vs deadline from trailing 3-month contribution pace
- **Activity search & filters** — text search (note/category/account), account dropdown, amount min/max; client-side on loaded month with result count + clear
- **Full history cache** — `loadHistory` / `getHistoryEntry` in `AppDataContext`; `useTransactionHistory` hook; marked stale on tx/account mutations

### Skipped (per user)

- Recurring transactions (needs new table — deferred)

### Verified

- `npm run build` passes locally and on Vercel (iad1)

### Deployed

- `npx vercel --prod --yes` — `dpl_12u4qX5Q7gNcmSTN6PsHGFo3VdSd` (latest production)
- Production alias: https://savings-tracker-azure.vercel.app

---

## 2026-06-23 (session 44 — goals summary bars)

### Changed

- **`GoalsProgressBars`** — new sidebar card showing all goals as horizontal progress bars, sorted lowest-% first
- **`SummarySection`** — goals bars placed at top of summary; removed redundant "Goals this month" list
- **`Dashboard`** — removed aggregate "Overall progress" pie chart (per-goal bars replace it)

### Verified

- `npm run build` passes locally

### Deploy status

- `npx vercel --prod --yes` — `dpl_CV9D4vX2mQn83gWEN7ajfB4egr1X` (latest production)
- Production alias: https://savings-tracker-azure.vercel.app

---

## 2026-06-23 (session 45 — transaction add fix)

### Fixed

- **`TransactionForm`** — category ids in `resetKey`; auto-fallback to first category when none selected
- **`AppDataContext`** — `mergeTransactionIntoCache()` after create; invalidate by transaction date period via `getPeriodForDate()`
- **`TransactionsPage`** — switch month picker to tx date month; clear type/account filters when they would hide new tx
- **`transactions.js`** — `getPeriodForDate()`, `transactionMatchesCacheFilters()`; transfer create loads single row (not full history)

### Deployed

- `npx vercel --prod --yes` — `dpl_BrDv9LqEZP25gdcTSULBYMu1b3AA` then `dpl_asdLrUn7GsVKVUNEX7YmQhbHtwk9` (latest production)
- Production alias: https://savings-tracker-azure.vercel.app

### Verified

- `npm run build` passes locally and on Vercel (iad1)

---

## 2026-06-23 (session 46 — remove Activity overview)

### Removed

- Activity **Overview** section (`NetWorthCard`, `InsightCards`, collapsible toggle) from `TransactionsPage`
- Full-ledger fetch path: `loadHistory`, `useTransactionHistory`, `AppDataContext.history` state
- Orphan files: `NetWorthCard.jsx`, `InsightCards.jsx`, `LineChart.jsx`, `netWorth.js`, `insights.js`, `useTransactionHistory.js`, `ProgressPieChart.jsx`

### Fixed

- **Tx cache keys** — `buildTransactionsCacheKey` uses `|` delimiter + `parseTransactionsCacheKey()` so UUID account ids parse correctly in `mergeTransactionIntoCache`
- **Invalidation prefixes** — `buildTransactionsCachePrefix(year, month)` for period-based stale marking

### Verified

- `npm run build` passes locally (bundle ~599 kB JS, down from overview/history code)

### Deployed

- `npx vercel --prod --yes` — `dpl_UESw1RoWFExdYPKfvyNsSaQzQS1a` (latest production)
- Production alias: https://savings-tracker-azure.vercel.app

---

## 2026-06-23 (session 47 — categories, recurring, bank icons)

### Added

- **Sub-categories** — `categories.parent_id`; tree UI on `/settings/categories`; grouped picker in `TransactionForm`
- **Category freedom** — no auto-seed; delete any category; bulk delete all; optional starter pack button
- **Recurring transactions** — `recurring_transactions` table; auto-post on app open; pause/skip; `/settings/recurring`
- **Bank icons** — `accounts.bank` slug; ICICI/SBI/HDFC/Axis stylized icons on `AccountForm` + `AccountCard`
- **Migration** — `supabase/add_subcategories_recurring_bank.sql`

### Changed

- **Settings** — Finance links replace inline category manager; budgets remain on main settings page
- **Backup** — v3 with `parent_name`, `bank`, `recurring_transactions`

### Fixed

- **`add_subcategories_recurring_bank.sql`** — `DROP FUNCTION IF EXISTS get_account_balances()` before recreate (Postgres `42P13` when return row type adds `bank` column); `DROP POLICY IF EXISTS` on recurring RLS for idempotent re-runs

### Deployed

- `npx vercel --prod --yes` — `dpl_FeHGJsUPndg94gMdPag3xoXZW8wD` (latest production)
- Production alias: https://savings-tracker-azure.vercel.app

### Verified

- `npm run build` passes locally and on Vercel (iad1)

---

## 2026-06-23 (session 48 — goals list + detail modal)

### Changed

- **`GoalsProgressBars`** — shows **days left** per goal (color-coded); rows clickable
- **`Dashboard`** — main “Your goals” column uses progress bars only; **`GoalCard` grid removed**
- **`GoalDetailModal`** — full goal detail on click (contributions, forecast, add/edit/delete); forecast + required monthly added to modal
- **`SummarySection`** — duplicate `GoalsProgressBars` removed (goals live in main column only)

### Verified

- `npm run build` passes locally

---

## 2026-06-23 (session 49 — daily recurring)

### Added

- **Daily recurring** — `frequency: 'daily'` in form + `advanceNextRunDate` via `addDays`
- **Migration** — `supabase/add_recurring_daily_frequency.sql` (widens CHECK constraint)

### Verified

- `npm run build` passes locally

---

## 2026-06-23 (session 50 — Activity pagination)

### Added

- **Activity pagination** — 10 / 50 / 100 per page; Previous/Next; range label; resets on filter/month change

### Changed

- **`TransactionRow`** — amount + **Edit** / **Delete** text buttons on one line (transfers: Delete only)

### Verified

- `npm run build` passes locally

---

## 2026-06-23 (session 51 — horizontal category chips)

### Changed

- **`CategoryTreeManager`** — parent + sub-categories in horizontal flex-wrap chip groups (replaces vertical indented list)

### Verified

- `npm run build` passes locally

---

## 2026-06-23 (session 52 — production deploy)

### Deployed

- `npx vercel --prod --yes` — `dpl_35QfDCM9dFrooiG4DYNYDF6kvT81` (latest production)
- Production alias: https://savings-tracker-azure.vercel.app

### Verified

- `npm run build` passes locally and on Vercel (iad1)

---

## 2026-06-23 (session 53 — full-width spending chart)

### Changed

- **`SummarySection`** + **`Dashboard`** — spending chart full desktop width via `goalsSlot` layout; stats row above chart; goals in right column
- **`CategoryBreakdownChart`** — `large` prop (300px desktop bar height)

### Verified

- `npm run build` passes locally

---

## 2026-06-23 (session 54 — chart label overlap fix)

### Fixed

- **`CategoryBreakdownChart`** — removed fixed 200px container vs 300px bars; amount labels above dedicated bar area (no overlap with tall bars)

### Verified

- `npm run build` passes locally

---

## 2026-06-23 (session 55 — production deploy)

### Deployed

- `npx vercel --prod --yes` — `dpl_9aMD9x3TVwRBRNeFkkPWhgvfiYz2` (latest production)
- Production alias: https://savings-tracker-azure.vercel.app

### Verified

- `npm run build` passes locally and on Vercel (iad1)

---

## 2026-06-23 (session 56 — merge Home + Summary tabs)

### Added

- **`HomePage.jsx`** — goals (`GoalsProgressBars` + modals) + embedded Activity (`TransactionsPage` with `embedded` prop)
- **`SummaryPage.jsx`** — dedicated charts/monthly breakdown page at `/summary`

### Changed

- **Navigation** — 3 tabs: **Home** (`/goals`), **Summary** (`/summary`), **Settings**; removed separate Goals / Activity tabs
- **`SummarySection`** — simplified; charts/stats/balances only (no `goalsSlot`)
- **`PersistentTabs`** — `/goals` → `HomePage`, `/summary` → `SummaryPage`; `/transactions` redirects to `/goals`
- **`BottomNav` / `SidebarNav`** — Home + Summary icons (`LayoutDashboard`, `BarChart3`)
- **`Dashboard.jsx`** — re-exports `HomePage` for compatibility

### Verified

- `npm run build` passes locally

---

## 2026-06-23 (session 57 — spending by category pie chart)

### Changed

- **`CategoryBreakdownChart.jsx`** — rewritten as **SVG pie chart**: slices proportional to category share of monthly spending; white stroke between slices; hover `<title>` with name, amount, budget; centered chart with responsive sizing via `large` prop
- **`constants.js`** — `fill` hex on each `COLOR_PALETTES` entry for SVG slice colors
- **Budget UX preserved** — header total spent / total budget; over-budget slices use rose (`#f43f5e`); legend shows `spent / budget`, %, and "over by X" badge

### Removed

- Vertical bar chart layout (bar height scaling, grid lines, horizontal scroll, dashed budget target lines per bar)
- **`compact` prop** — chart only rendered on Summary tab (`SummarySection`); sidebar bar mode no longer needed

### Superseded

- Session 32 vertical bar charts — replaced by pie chart (session 57)
- Session 54 bar label overlap fix — N/A for pie layout

### Verified

- `npm run build` passes locally

### Deploy status

- Shipped in v0.17 production deploy (`dpl_JAuw2D4fW8sw1RnA1KUFG6mtmx62`) — session 59

---

## 2026-06-23 (session 58 — chart settings menu)

### Added

- **`chartPreferences.js`** + **`useChartPreferences`** — load/save chart UI prefs in `localStorage` (`savings-lite-chart-preferences`)
- **Settings gear** (`Settings2`) top-right on `CategoryBreakdownChart` — popover panel with Done/Reset

### Changed

- **`CategoryBreakdownChart`** — supports **pie** and **donut** styles; donut shows total in center; legend sort by amount or name; toggle show/hide category list
- Slice order follows sort preference (amount default)

### Verified

- `npm run build` passes locally

---

## 2026-06-23 (session 59 — production deploy)

### Deployed

- `npx vercel --prod --yes` — `dpl_JAuw2D4fW8sw1RnA1KUFG6mtmx62` (latest production)
- Production alias: https://savings-tracker-azure.vercel.app
- Bundle includes: v0.15 Home + Summary tabs, v0.16 SVG pie chart, v0.17 chart settings

### Noted

- No GitHub remote configured — Vercel CLI deploy only
- PWA users may need force-close to pick up new bundle

### Verified

- `npm run build` passes locally and on Vercel (iad1)

---

## 2026-06-23 (session 60 — slice hover tooltip)

### Added

- **`SliceTooltip`** — rich HTML tooltip on slice hover/focus: category name, amount, % of spending, budget, over-by amount
- Tooltip positioned at slice midpoint above segment

### Changed

- **`CategoryBreakdownChart`** — slices `cursor-pointer`; dim non-hovered slices; thicker stroke on active slice; slices keyboard-focusable (`tabIndex={0}`)
- Native SVG `<title>` retained as screen-reader fallback

### Deploy status

- Not yet deployed to production (local only after session 60)

---

## 2026-06-23 (session 61 — resizable chart + summary trim)

### Added

- **Chart size preference** — `prefs.size` in `chartPreferences.js` (default 380px, min 200, max 560)
- **Drag resize handle** — bottom-right corner on chart; pointer drag updates size
- **Size slider** in chart settings popover

### Changed

- **`CategoryBreakdownChart`** — square chart sized via `prefs.size`; always center-aligned; responsive `min(size, 100%)` on narrow screens
- **`SummarySection`** — removed **Income by category** list card (Income stat in summary grid unchanged)

### Verified

- `npm run build` passes locally

### Deploy status

- Not yet deployed to production (local bundle includes sessions 60–61)

---

## 2026-07-04 (session 62 — Phase 2 commit + daily recurring fix)

### Added

- **Git commit on `master`** — `f912255` bundles Phase 2 finance app (114 files): auth, accounts, transactions, categories, budgets, recurring, PWA, desktop shell, Supabase migrations, project memory
- **`normalizeRecurringSchedule()`** in `recurringTransactions.js` — shared schedule normalization for create/update; clears `day_of_month` for non-monthly rules; recalculates `next_run_date`

### Changed

- **`add_recurring_daily_frequency.sql`** — idempotent `DO` block drops any existing frequency CHECK on `recurring_transactions` before re-adding with `daily`
- **`add_subcategories_recurring_bank.sql`** — appended same frequency CHECK fix at end (re-run safe for DBs created before session 49)
- **`RecurringTransactionForm`** — “Every” label shows unit (days/weeks/months/years) for selected frequency
- **`updateRecurringTransaction`** — recalculates schedule when frequency/start/interval/day fields change

### Fixed

- **Daily recurring create fails** — Postgres CHECK on `frequency` rejected `daily` on DBs migrated before session 49; migration + app error mapping (`assertRecurringNoError`) with actionable message
- **Local build** — `node_modules` missing Rolldown native binding + non-executable `vite` binary; fixed via `rm -rf node_modules && npm install`

### Verified

- `npm run build` passes locally (Vite 8.0.16, ~834ms–1.4s)

### Not done (manual follow-up)

- **Git push** — no `origin` remote configured; push blocked pending remote URL
- **Supabase** — run `add_recurring_daily_frequency.sql` (or re-run end of `add_subcategories_recurring_bank.sql`) on production if daily recurring still fails
- **Production deploy** — local fixes not yet on Vercel

---

## 2026-07-04 (session 63 — separate tabs, USD goals, category snapshots)

### Added

- **4-tab navigation restored** — Goals · Activity · Summary · Settings (`/goals`, `/transactions`, `/summary`, `/settings`)
- **`transactionCategory.js`** — `resolveTransactionCategory()`, `fetchCategorySnapshot()`, `categorySnapshotFromRow()`
- **Migration** — `supabase/add_transaction_category_snapshot.sql` — `category_name`, `category_color`, `category_is_savings` on `transactions`

### Changed

- **`HomePage`** — goals only; title “Goals”; removed embedded `TransactionsPage`
- **`PersistentTabs`** — `/transactions` is its own tab again; removed redirect to `/goals`
- **`BottomNav` / `SidebarNav`** — 4 columns; icons Target + Receipt; labels Goals / Activity
- **`SummarySection`** — “Add transaction” / “View transactions” links → `/transactions?month=…`
- **`TransactionsPage`** — removed `embedded` prop; month query stays on Activity tab
- **`deleteCategory` / `deleteAllCategories`** — freeze category label onto linked transactions before delete

### Fixed

- **USD goal hidden on Goals tab** — `GoalsProgressBars` filtered by `profile.default_currency`; INR goals caused USD goals (e.g. Indmoney) to be omitted; now shows all goals
- **Category delete/rename changed past transactions** — transactions only stored `category_id`; delete nullified link; rename changed joined label; snapshot fields + display prefer snapshot

### Verified

- `npm run build` passes locally

### Not done (manual follow-up)

- **Supabase** — run `add_transaction_category_snapshot.sql` for snapshot columns + backfill
- **Production deploy** — session 63 changes local only

---

## 2026-07-04 (session 64 — Activity table + pagination)

### Changed

- **Activity pagination** — controls only at bottom of transaction list (removed duplicate top bar)
- **`TransactionRow`** — shared `TRANSACTION_TABLE_GRID` aligns header + rows on desktop: Icon · Description · Account · Amount · Actions
- **`TransactionTableHeader`** — exported from `TransactionRow.jsx`; column headers match row grid
- **Edit/Delete actions** — Lucide `Pencil` / `Trash2` icon buttons with `aria-label` (replaces text links)

### Verified

- `npm run build` passes locally

---

## 2026-07-04 (session 65 — Goals cards, Activity polish, Settings trim)

### Changed

- **Goals tab** — `GoalCard` responsive grid (`1→2→3→6` cols on `xl`); `compact` mode hides track badge, contributions accordion, forecast; **days left** top-right only (no end date row)
- **`HomePage`** — “New goal” dashed CTA below card grid; removed header button and mobile FAB
- **Navigation order** — Summary first in `BottomNav` / `SidebarNav`; `/` and PWA `start_url` → `/summary`; unknown paths fallback to `/summary` in `PersistentTabs`
- **Activity nav icon** — `RupeeIcon` (₹) replaces Lucide `Receipt` on Activity tab
- **Activity layout** — filters in one card above list; transaction table full page width (removed desktop sidebar column layout)
- **Activity filters** — type chips only (All / Expense / Income / Transfer); removed search, account dropdown, min/max amount
- **`TransactionForm` / `RecurringTransactionForm`** — category chips in single `flex-wrap` row; compact `categoryChipBase`; subcategories labeled `Parent · Child`
- **`.chip-row`** — `flex-wrap` instead of `flex-nowrap` (global)
- **Settings** — removed **Budgets** section (`BudgetManager`); single vertical stack for Account, Preferences, Balances, Finance, Data, Sign out (no `lg:grid-cols-2`)

### Superseded

- **`GoalsProgressBars`** on Goals tab — replaced by `GoalCard` grid (session 65)
- **Settings Budgets UI** — removed from Settings page; `categories.monthly_budget` + chart budget display unchanged (F-76 data layer retained)
- **Default landing tab** — was `/goals`; now `/summary` (session 65)
- **Activity advanced filters** — search/account/amount removed (session 65)

### Verified

- `npm run build` passes locally

---

## 2026-07-04 (session 66 — Summary Overall / Monthly tabs)

### Added

- **Summary view toggle** — segmented **Overall** | **Monthly** tabs in `SummarySection`; default **Overall**
- **All-time transaction cache** — `buildOverallTransactionsCacheKey()`; `useTransactions({ allTime: true })` loads full history via `getTransactions()` without date bounds
- **`sumAllGoalContributions()`** — lifetime goal savings in Overall view

### Changed

- **`SummarySection`** — Overall shows all-time income/expenses/savings/goals + spending chart; Monthly keeps month picker and per-month stats
- **`groupSummariesByCurrency()`** — `allTime` flag; skips monthly budget lines on Overall chart (`includeBudgets: false`)
- **`AppDataContext.loadTransactions`** — supports `allTime` branch alongside month-scoped fetch
- **`SummaryPage`** subtitle — “Overall and monthly breakdown”

### Superseded

- **Summary monthly-only** — user picks Overall or Monthly tab (session 66)

### Verified

- `npm run build` passes locally

---

## 2026-07-04 (session 67 — category spending heatmap)

### Changed

- **`CategoryBreakdownChart`** — spending by category shown as a **heatmap** (flex tiles sized by share of total; color intensity by relative spend); replaces pie/donut SVG chart
- **Heatmap tiles** — category name, amount, % on each cell; hover/focus tooltip with budget/over-by; over-budget categories in rose
- **Chart settings** — sort tiles by amount/name; show/hide category list; removed pie/donut style toggle and resize handle/slider
- **`chartPreferences.js`** — prefs simplified to `{ showLegend, sortBy }`; legacy pie/donut/size keys ignored on load

### Superseded

- **Category pie/donut chart** — heatmap session 67 (F-129); pie code removed from `CategoryBreakdownChart.jsx`
- **Resizable chart size** — removed with heatmap (session 61 `prefs.size` no longer used)

### Verified

- `npm run build` passes locally

---

## 2026-07-04 (session 68 — heatmap category transactions modal)

### Added

- **`CategoryTransactionsModal.jsx`** — read-only modal listing transactions for a heatmap category; 10 per page with Previous/Next pagination
- **`getTransactionExpenseCategoryKey()` / `filterTransactionsForHeatmapCategory()`** in `monthlySummary.js` — same dedupe-key bucketing as heatmap aggregation

### Changed

- **`CategoryBreakdownChart`** — heatmap tiles clickable; opens modal with filtered transactions scoped to Summary currency and view (Overall all-time vs Monthly month)
- **`SummarySection`** — passes `transactions` prop into chart for modal filtering
- **Chart settings** — sort tiles by amount/name only; **removed** category list below heatmap (`showLegend` pref dropped from `chartPreferences.js`)

### Superseded

- **Category list under heatmap** — heatmap-only layout (session 68); v0.24 note about toggling list is obsolete

### Verified

- `npm run build` passes locally

---

## 2026-07-04 (session 69 — production deploy + git remote)

### Deployed

- **Production:** [savings-tracker-azure.vercel.app](https://savings-tracker-azure.vercel.app) — `dpl_7xNLvAb4tVxRCePmp1A88cM7S9hV` (heatmap + Overall/Monthly Summary + category tx modal)
- **Vercel build:** `npm run build` succeeded on iad1; Supabase env vars present for Production + Development

### Git

- **Commit:** `550a09e` on `master` — “Replace summary pie chart with heatmap and category transaction modal.”
- **Remote added:** `origin` → `https://github.com/nitinsinghbalyan/Savings-Tracker-WebApp.git`

### Not done (manual follow-up)

- **`git push -u origin master`** — blocked without GitHub credentials in non-interactive shell; run locally after auth
- **Remote divergence** — GitHub `master` at `3b3344f` may differ from local `550a09e`; reconcile before push if rejected
- **Supabase migrations** (if not applied): `add_recurring_daily_frequency.sql`, `add_transaction_category_snapshot.sql`

---

## 2026-07-05 (session 70 — Activity page fix)

### Fixed

- **Activity broken without snapshot migration** — create/update transaction failed when `category_name`/`category_color`/`category_is_savings` columns missing on `transactions`
- **`isMissingSnapshotColumnError()`** in `errors.js` — detects Postgres `42703` / PostgREST `PGRST204`
- **`createTransaction` / `updateTransaction`** — retry insert/update without snapshot fields when columns absent
- **`freezeTransactionSnapshotsForCategories`** — skip snapshot freeze on delete when columns absent
- **Empty month stuck loading** — tx cache entries track `loaded`; `useTransactions` refetches only when `!loaded || stale`
- **Invalid transaction dates** — `formatTransactionDateLabel()` guards null/invalid dates (no list crash)
- **`TransactionsPage`** — mount `TransactionForm` only when `formOpen` (not on every tab visit)

### Changed

- **`SidebarNav.jsx`** — fix malformed tabs array (Activity + Settings on separate lines)

### Verified

- `npm run build` passes locally

---

## 2026-07-06 (session 71 — production deploy)

### Deployed

- **Production:** [savings-tracker-azure.vercel.app](https://savings-tracker-azure.vercel.app) — `dpl_9Vx2e5VejXN4teqtWqYvvogPKu56` (Activity snapshot fallback)
- **Prior deploy:** `dpl_FL8ipthCHE6tsPMVBhRymfKvuEvq` (same fix bundle, session 70)
- **Vercel build:** `npm run build` succeeded on iad1

### Git

- **Commit:** `b1a24b3` on `master` — “Fix Activity page when category snapshot migration is missing.”
- **Push:** still pending GitHub auth in non-interactive shell

### Not done (manual follow-up)

- **`git push -u origin master`** — run locally after `gh auth login` or credential helper
- **Recommended migration:** `add_transaction_category_snapshot.sql` — fallback works but labels won’t freeze on category delete until applied

---

## 2026-07-06 (session 72 — savings/goal Activity highlight + no double count)

### Added

- **`supabase/add_transaction_goal_link.sql`** — `transactions.goal_id`; `contributions.source_transaction_id`
- **`transactionGoal.js`** — `buildGoalLinkedTransactionIds()`, `countsAsCategorySavings()`, `shouldHighlightSavingsOrGoal()`, `isSavingsCategoryTransaction()`
- **`isMissingGoalLinkColumnError()`** — graceful fallback when goal link columns absent

### Changed

- **Activity rows** — light green background (`bg-emerald-50`) for savings-category expenses and goal-linked transactions (`TransactionRow.highlightSavingsOrGoal`)
- **Summary savings** — goal-tagged transactions excluded from **category Savings** (counts only in **Goals** via contribution); fixes double count when savings category + goal chip used together
- **`createTransaction`** — stores optional `goal_id` when user tags a goal
- **`addContribution`** — stores optional `source_transaction_id` linking back to ledger tx
- **`buildMonthlySummary`** — uses `countsAsCategorySavings()` with goal-linked tx set from goals + transactions

### Verified

- `npm run build` passes locally

---

## 2026-07-06 (session 73 — production deploy)

### Deployed

- **Production:** [savings-tracker-azure.vercel.app](https://savings-tracker-azure.vercel.app) — `dpl_9aLjkrW34G3jPFw9j4drawmRLGcx` (savings/goal highlight + no double count)
- **Vercel build:** `npm run build` succeeded on iad1

### Not done (manual follow-up)

- **Git commit/push** — session 72 changes deployed from local working tree; not yet committed on `master`
- **Supabase migration:** run `add_transaction_goal_link.sql` for durable goal↔tx linking (app has column-missing fallback)

---

## 2026-07-06 (session 74 — delete tx syncs goal contributions)

### Fixed

- **Goal not updated on transaction delete** — deleting a goal-linked transaction left the contribution in place (`source_transaction_id` FK is `ON DELETE SET NULL`, not cascade)
- **`deleteContributionsForTransaction()`** — removes contributions linked by `source_transaction_id` or legacy note/date/amount match before deleting the tx
- **`findLinkedContributionIds()`** — resolves contribution ids for a ledger transaction
- **`deleteTransaction(id, { goals })`** — returns `{ id, deletedContributionIds }`; `AppDataContext` optimistically removes contributions and `refreshGoals()`

### Changed

- **`runTransactionsMutation`** — only merges create/update results into tx cache (`type` + `transaction_date` guard); delete result no longer corrupts cache

### Verified

- `npm run build` passes locally

### Not done (manual follow-up)

- **Production deploy** — session 74 local only
- **Git commit** — sessions 72–74 still uncommitted on `master` (at `b1a24b3`)

---

## 2026-07-27 (session 74 commit)

### Git

- **Commit:** `6aa65da` on `master` — “Fix Activity loading and sync goals with categories and ledger.” Bundles sessions 72–74 app changes, `src/lib/goalCategory.js`, and the project-memory updates through v0.28
- **Identity configured:** `user.name = Nitin Singh`, `user.email = nitinsinghbalyan@gmail.com` (global)

---

## 2026-07-28 (session 75 — performance optimization pass)

### Changed

- **`vite.config.js`** — manual chunk splitting (`react-vendor`, `supabase`, `react-router`, `date-fns`, `lucide`), build compression
- **`vercel.json`** — long-lived immutable cache headers for hashed assets
- **Route-level code splitting** — `AuthenticatedRoutes`, `SettingsRoutes`, `LoginPage`, modals, and `CategoryBreakdownChart` moved behind `lazy()` + `Suspense`
- **`PersistentTabs`** — idle-time route prefetch via `requestIdleCallback`
- **`AppDataContext`** — memoized context value; reduced re-render fan-out
- **`index.css`** — `content-visibility: auto` on transaction day groups (reverted in session 76)
- **`index.html`** — font/preconnect hints

### Deployed

- **Production:** `dpl_Cw75nJLjSKD9qxSM1BsCshFfup7c` (2026-07-28 10:22 IST)

### Git

- **Commit:** `100be5b` on `master` — “Enhance app performance and user experience with lazy loading and improved caching.”

---

## 2026-07-28 (session 76 — Summary + Activity first-load regressions)

### Fixed

- **Summary tab blank on first paint** — `SummaryPage` and `CategoryBreakdownChart` reverted to eager imports; lazy-loading the default tab flashed the `Suspense` fallback before any content. Added a skeleton (`!dataReady || initialLoading`) instead of rendering an empty summary
- **Activity blank until a filter chip was toggled** — `useTransactions` now fetches whenever the tab is mounted rather than gating on `isTabActive`; `cacheKey` added to the effect deps so the first "All" slot triggers a load; `initialLoading` simplified to `enabled && !entry.loaded`
- **`content-visibility` removed** from `.tx-day-group` — it suppressed rendering of the initial ledger paint
- **`PersistentTabs`** — active tab mounts during render instead of waiting on `useEffect`, which had delayed the first Activity fetch

### Changed

- **`AppDataContext.loadTransactions`** — `txCacheRef` for fresh cache reads plus `txInflightRef` request de-duplication; `clearAll` clears in-flight map

### Deployed

- **Production:** `dpl_5XqosPbkdVQa5cYhNucX4sWVEYoL` (10:32 IST), then `dpl_64jGvUsKvR2sgvAmFHp3WQb2vFK8` (10:39) and `dpl_ADKB9G2PiKnoRB9gSQg1xdzDJNcQ` (10:40) back-to-back

### Git

- **Commit:** `52f9984` on `master` — “Refactor transaction loading and caching for improved performance and user experience.”

---

## 2026-07-28 (session 77 — Add transaction modal layout)

### Changed

- **`TransactionForm`** — Save moved into the modal header next to Close (reachable without scrolling the form)
- **Category chips horizontal** — `categoryRows` merges unlabeled root categories into a single scrollable row per group; each row scrolls on the x-axis instead of wrapping into tall vertical stacks

### Deployed

- **Production:** `dpl_4XwD9zKTXek2f6xQuqdBwob3LAQ6` (10:54 IST) — current live bundle

### Not done (manual follow-up)

- **Git commit** — session 77 deployed from the working tree; still uncommitted

---

## 2026-08-01 (session 78 — goal↔category migration fallback + explicit goal picker)

### Fixed

- **“Could not link this goal to a category. Run the goal-category migration in Supabase, then try again.”** — `HomePage.handleAddMoney` threw whenever `ensureGoalCategory()` returned null. It now tolerates a null category, recording the transaction with `category_id: null` and still writing `goal_id` + the contribution. Adding money to a goal no longer depends on the migration
- **No way to attach an expense to a goal from the Add transaction modal** — goal linking was only reachable by selecting a goal-linked savings category, and those categories cannot exist while `categories.goal_id` is missing, so the option was invisible

### Added

- **Explicit “Add to goal (optional)” chip row** in `TransactionForm` — horizontal scrollable `None` + one chip per goal; writes `values.goal_id` straight through to the existing `onSubmit(..., { goalId })` path, which relies only on `transactions.goal_id` and `contributions.source_transaction_id`
- **`effectiveGoal`** — explicit pick wins, then a goal implied by the chosen category (`category.goal_id`, then `goals.linked_category_id`); drives the "Counts toward goal" hint including the cross-currency conversion note
- **Edit mode** — read-only "Counts toward goal … Delete and re-add to change this" line, replacing the hint lost when the picker was scoped to new transactions

### Verified

- **Live schema audit** against production Supabase via PostgREST (`select=<column>&limit=1`; `42703` ⇒ column absent): `categories.goal_id` and `goals.linked_category_id` **missing**; `transactions.goal_id`, `contributions.source_transaction_id`, `transactions.category_name`, `categories.is_savings`, `categories.monthly_budget`, `categories.parent_id`, `recurring_transactions.frequency` all **present**
- `npx vite build` passes (~500ms); no lint errors in touched files

### Deployed

- **Production:** `dpl_CP8Ma31JRgHr3G1zFGmqJEuBgvLo` (2026-08-01 11:28 IST) — alias `savings-tracker-azure.vercel.app` verified resolving to it, HTTP 200
- **Prior production:** `dpl_4XwD9zKTXek2f6xQuqdBwob3LAQ6` (session 77 modal layout)

### Not done (manual follow-up)

- **Run `supabase/add_goal_category_link.sql`** in the Supabase SQL Editor — only the anon key is available locally, so DDL cannot be applied from the repo. Until then there are no auto-created goal categories and no **Goals** group in the category picker
- **Git commit** — sessions 77–78 deployed from the working tree; still uncommitted on `master` (at `52f9984`)

---

## 2026-08-02 (session 79 — add-to-goal missing from Activity)

### Fixed

- **Add money to a goal did not show up in Activity** — cache merge skipped overall keys (`parseTransactionsCacheKey` required numeric year/month); month invalidation used `monthStartDay = 1` even when the profile used a custom start; uncategorized goal expenses labeled **"Transfer"**; `isMissingGoalLinkColumnError` was broad enough to strip `goal_id` on unrelated FK errors
- **`runTransactionsMutation`** — always functional-merge into matching slots **and** invalidate the transaction’s month prefix + `overall|` so Activity/Summary refetch even when no slot existed to merge into
- **`HomePage.handleAddMoney`** — passes `monthStartDay` from profile; stamps `category_name` / `category_color` / `category_is_savings` from the goal when the category link is missing; refuses to continue without a returned tx id
- **`TransactionRow`** — uncategorized expense/income titles are "Expense"/"Income", not "Transfer"
- **`ensureGoalCategory`** — link failures are best-effort; still returns the created category

### Changed

- **`parseTransactionsCacheKey` / `transactionMatchesCacheFilters`** — support `overall|…` all-time cache keys
- **`createTransaction`** — accepts optional snapshot overrides from the caller
- **`isMissingGoalLinkColumnError`** — only treats true missing-column / schema-cache misses, not FK `23503`

### Deployed

- **Production:** `dpl_FjzAXxKSDgG3cfKUMf9G5pQ6ZZJb` (2026-08-02 20:31 IST)
- **Prior production:** `dpl_CP8Ma31JRgHr3G1zFGmqJEuBgvLo` (session 78)

### Note

- **`add_goal_category_link.sql`** — by session 79 the columns were present on production (user applied the migration after session 78). App still degrades if they are missing.

---

## 2026-08-02 (session 80 — two-step add transaction journey)

### Changed

- **`TransactionForm`** create flow is a two-step wizard:
  1. **Amount** — type toggle + large amount display + on-screen numeric keypad (no native number input); Continue when amount &gt; 0
  2. **Details** — tappable amount summary (back to step 1); wrapping account chips; categories above optional goals (both `flex-wrap`, no horizontal scroll); date; note; **Make recurring** checkbox with Daily/Weekly/Monthly/Yearly (default monthly)
- **No goal selected by default**; tap again to clear; submit uses **only** explicit `goal_id` (no category→goal auto-link)
- **Goal-linked categories** filtered out of the Category section (they belong under Goals)
- **Edit mode** remains a single scrolled form (no keypad wizard); transfers hide recurring
- **`TransactionsPage.handleSubmit`** — when `options.recurring` is set, also calls `createRecurringTransaction` with the same type/amount/account/category/note and schedule (`start_date` = tx date)

### Deployed

- **Production:** `dpl_8dmxQz1Gv8bRBauLzGDKxEFhqVRU` (2026-08-02 20:37 IST) — current live bundle
- **Prior production:** `dpl_FjzAXxKSDgG3cfKUMf9G5pQ6ZZJb` (session 79)

### Verified

- `npx vite build` passes; no lint errors in touched files

### Not done (manual follow-up)

- **Git commit** — sessions 77–80 still uncommitted on `master` (at `52f9984`); GitHub push pending auth
- **Project memory** — this entry (session 80)

---

## 2026-09-05 (session 81 — paper-and-ink redesign, mobile)

Implements artboards **1e (mobile)** and **1f (settings)** from the Claude Design
canvas "Goal Tracker App Redesign"
(`a2ce9821-42c4-41f2-a8bd-7cde6523c259`), imported via the design MCP.

### Added

- **Design system** — Outfit (headings), DM Sans (text), DM Mono (all numbers, so
  ledger columns align). `.n` class in `index.css` carries `font-feature-settings: 'tnum'`
- **Tailwind tokens** — `paper` (DEFAULT/card/sunk/rail/line), `ink`
  (DEFAULT/muted/soft/faint/rule/hairline), `accent`, `positive`, `negative`
- **`SegmentedTabs.jsx`** — Month / Goals / Ledger / More as a top segmented
  control on the `#EDE7DC` track
- **Per-day spend sparkline** in the Summary balance card, bucketed from
  `transactions` by `transaction_date` per currency, scaled to the month peak,
  today highlighted

### Changed

- **`PageHeader`** — Outfit title on paper with the segmented tabs beneath;
  desktop keeps a card ground and hairline rule since the sidebar still carries nav
- **`AppShell`** — `BottomNav` removed (nav moved to the top on mobile);
  `.app-main` 4.5rem bottom padding reservation dropped
- **`GoalCard`** — paper ground, 3px goal-colour **top** edge replacing the left
  stripe, days-left as a mono chip, amounts in tabular figures
- **`HomePage`** — goals split into **In progress** and **Not started**; unfunded
  goals collapse to a plain colour-bar list instead of padding the grid with
  empty cards. This was the stated point of the redesign: a card is the wrong
  container for six numbers
- **`SummarySection`** — leads with Balance, then the sparkline, then
  Spent / In / To goals beneath a hairline. Monthly/Overall toggle restyled
- **`SettingsSection` / `SettingsRow`** — plain hairline-ruled list instead of
  cards nested in cards; signed-in address beside the title
- **Body and shell** moved off `slate-50` onto cream paper

### Fixed

- **Month tab blank after first deploy** — see `error-history.md` 2026-09-05.
  A `useMemo` was placed above the `useTransactions` call it read from

### Deployed

- **Production:** `dpl_8CZUT64NbMQy8U5pV1xHRM7v1Chz` (2026-09-05) — aliased to
  `savings-tracker-azure.vercel.app`; carries the Month tab fix
- **Superseded same day:** `dpl_EDTP4ht9osSyhkTgwVcEix9ASirC` — the redesign deploy that shipped the
  Month tab crash. Production was broken between the two
- **Prior production:** `dpl_8dmxQz1Gv8bRBauLzGDKxEFhqVRU` (session 80)

### Git

- **Commit:** `e70899e` on `master` — the redesign (12 files, +338/−114)
- **GitHub:** `origin/master` force-updated `3b3344f...e70899e`. The remote had
  held an unrelated Next.js rewrite ("RupeeRise") with **no common ancestor**;
  that history survives on `origin/cursor/setup-dev-environment-cb6b` at `6ff908b`
- A stray duplicate branch `vite-app` was created at the same SHA during this
  session and should be deleted

### Decisions deferred

- **Desktop direction not chosen.** The canvas offers 1a/1b (Safe — sidebar +
  cards, fixed hierarchy) and 1c/1d (Radical — top ribbon, month spread with
  per-day bars). These are alternatives for the same screens, so only mobile was
  built. Desktop still renders the pre-redesign layout

### Not done (manual follow-up)

- **Authenticated screens never visually verified.** Sign-in blocks agent
  testing; only the login page was confirmed to render with a clean console.
  Month / Goals / Ledger / Settings need a human pass on a real device
- **`BottomNav.jsx` is now dead code** — nothing imports it;
  `ModalShell`'s `useBottomNavAutoHide` is inert
- **Desktop artboards** 1a/1b/1c/1d unimplemented pending the direction call
- **"Today" ledger rows** from 1e (coloured dot + name + amount) not done

---

## 2026-09-10 (session 83 cont. — migration applied, and an RLS hole closed)

### Fixed

- **Security: the net worth tables were world-readable.** `add_net_worth.sql`
  was run and created everything, but its `ENABLE ROW LEVEL SECURITY` block did
  not take effect. Supabase grants new `public` tables to `anon` by default, so
  the file's `GRANT ... TO authenticated` restricted nothing — **48 holdings
  (with names and values) and the net worth snapshot were readable by anyone
  with the anon key, which ships in the client bundle**
- **`supabase/fix_net_worth_rls.sql`** (new) — `ENABLE` + `FORCE ROW LEVEL
  SECURITY`, all 12 policies recreated behind `DROP POLICY IF EXISTS`, then
  `REVOKE ALL ... FROM anon`. Idempotent, ends with a `pg_class.relrowsecurity`
  verification query
- **`add_net_worth.sql` hardened** with the same `FORCE` + `REVOKE` and the
  verification query, so re-running it cannot recreate the hole

### Verified

- Before: anon `GET /rest/v1/holdings?select=*` returned **48 rows** while
  `accounts` returned 0 — proving it was these tables, not the whole schema
- After: `holdings`, `net_worth_snapshots` and `contribution_plans` all return
  **`401` / `42501 permission denied`** to anon. Stricter than the rest of the
  schema, which returns 200 with 0 rows via RLS filtering
- `user_profiles.net_worth_target` / `net_worth_target_date` present

### Not done (manual follow-up)

- **Anonymous *write* access was never tested.** Given the same default grants
  anon likely had INSERT/UPDATE/DELETE too; testing it would have meant writing
  junk into production. The fix revokes all privileges, so reads and writes are
  closed together — but treat the pre-fix window as write-exposed
- **The exposure window** ran from whenever `add_net_worth.sql` was applied
  until `fix_net_worth_rls.sql` was run on 2026-09-10. No way to tell from here
  whether anyone read the data
- **The signed-in Worth tab is still unverified** — agent testing stops at the
  login page. The `REVOKE`/`FORCE RLS` change should be transparent to
  authenticated users (grants and policies intact, and the app writes `user_id`
  on every insert), but it has not been observed working

## 2026-09-07 (session 83 — Net worth: assets, liabilities and a target)

Adds a fifth tab, **Worth**, replacing a hand-maintained net-worth spreadsheet.
The workbook was read for structure only — **no values from it were imported,
seeded or hard-coded**; the app starts empty.

### Added

- **`supabase/add_net_worth.sql`** — `holdings`, `net_worth_snapshots`,
  `contribution_plans`, each with the standard four-policy RLS block and
  `GRANT`s, plus `user_profiles.net_worth_target` / `net_worth_target_date`.
  Schema only, no seed rows. **Not yet applied on production**
- **`src/lib/netWorth.js`** — the pure aggregation. `holdingValue`,
  `groupHoldings`, `buildNetWorth`, `buildTargetProgress`, `netWorthCurrencies`.
  No I/O, so the UI and the snapshot writer cannot disagree
- **`src/lib/holdings.js` / `netWorthSnapshots.js` / `contributionPlans.js`** —
  services in the `accounts.js` shape
- **`src/hooks/useNetWorth.js`** — owns its own fetch with a module-level cache
- **`src/pages/NetWorthPage.jsx`** + `src/components/netWorth/` (8 components)
- **`isMissingRelationError` / `isMissingNetWorthTargetColumnError`** in
  `errors.js`; **`saveNetWorthTarget`** in `profile.js`

### Changed

- **`PersistentTabs`** — `/worth` registered (lazy; it is not the default tab)
  and added to the idle prefetch order
- **`SegmentedTabs`** — fifth pill `Worth`; pill text `text-xs` → `text-[11px]`
  so five fit at 375px
- **`SidebarNav`** — `Worth` with lucide `Landmark`, matching this file's
  still-legacy `brand`/`slate` styling rather than introducing paper tokens
- **`SummarySection`** — a compact `NetWorthCard` above Balances

### Design notes

- **Hybrid source, with a double-count guard.** Liquid assets and credit-card
  debt are read live from `accounts`; `holdings` carries only what the ledger
  cannot see. A holding with `linked_account_id` is skipped in the manual pass
  because the account row already supplies it. A credit account in surplus
  contributes `max(0, -balance)` = 0, never an asset
- **No unbounded ledger read anywhere.** This is the failure that got F-87
  removed in session 46. History is `net_worth_snapshots`, capped at 24 rows;
  actual-vs-plan reads only transactions already in the context cache
- **Not added to the `AppDataContext` bootstrap.** That `Promise.all` already
  fires five requests before first paint (F-135/F-136). `useNetWorth` fetches on
  first activation of the Worth tab instead, and the Summary card calls it with
  `enabled: false` — it renders from cache only, gated on `loaded` so it can
  never show a misleading accounts-only figure
- **`contribution_plans` is a new table, not `categories.monthly_budget`** —
  budgets are spending ceilings consumed by the Summary heatmap; these are
  savings floors

### Verified

- All 20 new/changed modules transform through vite, and each serves the exact
  export names its consumers import
- **Arithmetic proven** against fixtures with hand-computed expectations:
  `assets.total`, `liabilities.total`, `netWorth`, `targetEligible` and
  `target.delta` all exact. Edge cases covered: archived holdings excluded,
  linked holdings counted once, credit surplus contributing zero, a USD holding
  absent from the INR block, quantity x price valuation
- **Components proven to render** via `vite build --ssr` +
  `renderToStaticMarkup` — 21 cases including negative net worth, unset target,
  empty groups, 0/1/3-point trends, and the add and edit forms
- Declaration order checked in `SummarySection` (hook :43, first `useMemo` :54)
  and `NetWorthPage` — no TDZ, the class that blanked the Month tab in session 81
- App boots with a clean console

### Deployed

- `dpl_CLvf9mCYg7bqD9HJV9RztHdZbwv3` — `▲ Aliased` to
  `savings-tracker-azure.vercel.app`, `readyState: READY`, target production.
  Commit `904b116`
- **The plain `npx vercel --prod --yes` failed with `"Not authorized"` again**,
  but *not* for session 82's reason. `whoami` returned the correct owner and
  `/v2/user`, `/v2/teams/<orgId>` and the project all returned **200** — the
  account was fine. Adding **`--scope singhnitin-6610s-projects`** deployed
  immediately. Use the scoped form from now on; see `error-history.md`
- Verified on production: `/` 200, `/worth` 200 (SPA rewrite holds on a route
  the server has no file for), and the new `NetWorthPage` chunk is served

### Not done (manual follow-up)

- **`add_net_worth.sql` is not applied.** Until it is, the Worth tab shows live
  account balances plus a migration hint — verified by code path, not observed
- **Not seen rendering with real data.** The app is behind sign-in and agent
  testing stops at the login page, so the authenticated Worth screen, the
  five-pill mobile layout at 375px, and the snapshot write are **unobserved**.
  TC-197...TC-206 are `not-run`
- `eslint` could not be completed on this machine — every run exceeded the
  time limit and was killed while competing with vite for CPU
- Desktop layout for the Worth tab is unstyled beyond the shared page container
  (F-146 desktop direction still unchosen)

## 2026-09-06 (session 82 — Savings restored on Summary, with breakdown)

Session 81's redesign dropped the `categorySavings` figure to match artboard
1e's three-cell row. This restores savings as a **combined** total and itemises
where it went.

### Added

- **`SavingsBreakdownList.jsx`** — presentational, two hairline-separated
  sections each with its own subtotal: **By category** (`bySavingsCategory`,
  subtotal `categorySavings`) and **To goals** (`byGoalSavings`, subtotal
  `goalSavings`). The subtotals add to the Savings cell, so the headline is
  verifiable by reading down
- **`goalColors`** lookup in `SummarySection` — `byGoalSavings` entries carry no
  colour, so each goal's palette is resolved by id from `goals`

### Changed

- **Summary balance card** — the third cell is now **Savings** (`summary.savings`)
  instead of **To goals** (`summary.goalSavings`). Row stays three cells

### Notes

- **No calculation was added.** `savings`, `bySavingsCategory`, `goalSavings` and
  `byGoalSavings` were all already computed in `monthlySummary.js` and had zero
  consumers repo-wide. This was pure wiring — the data layer needed no edit,
  which is the signal the design matched it
- **No `isMonthly` branching** in the new UI; Monthly vs Overall is fully
  absorbed upstream by `useTransactions` and `groupSummariesByCurrency`

### Verified

- Both changed modules transform cleanly via the vite dev server
- Declaration order checked: `goals` (38) → `summaries` (94) → `goalColors` (120)
  → `renderSavingsBreakdown` (125) → use (287). No TDZ, the failure mode that
  blanked the Month tab in session 81
- **Logic proven against synthetic fixtures** by importing `monthlySummary.js`
  through the dev server and running it in the browser (its import chain needs
  `import.meta.env`, so bare node cannot load it). With a savings-category
  expense of ₹1,000, a goal-linked savings expense of ₹2,000, an ordinary ₹500
  expense and ₹5,000 income, **in both Monthly and Overall**:
  `categorySavings=1000`, `goalSavings=2000`, `savings=3000`,
  `categorySavings + goalSavings === savings`, `expenses=500`, and the
  goal-linked "Silver" row appears **only** under goals — not double counted
- App boots with a clean console

### Not done (manual follow-up)

- **Not seen rendering with real data.** The Summary tab is behind sign-in and
  agent testing stops at the login page. TC-193…TC-196 are `not-run`
- ~~Deploy blocked~~ — **resolved.** Deployed as
  `dpl_GzKqH9KVoJTJdRw4nWtSs4M7KVKo`, aliased to
  `savings-tracker-azure.vercel.app`. The `"Not authorized"` failures were a
  **wrong Vercel account**, not an expired session — see `error-history.md`
  2026-09-06
- `savingsRate` and a standalone combined `savings` stat remain unsurfaced
  (F-72 superseded; still computed)

