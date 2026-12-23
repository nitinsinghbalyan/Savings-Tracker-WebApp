# Features

**Last updated:** 2026-12-23 (v0.50)

| ID | Feature | Status | Notes |
|----|---------|--------|-------|
| F-01 | Project scaffold (React + Vite + JS) | done | `savings-tracker` template |
| F-02 | Tailwind CSS v3 configured | done | `tailwind.config.js`, `@tailwind` in `index.css` |
| F-03 | Supabase client (`src/lib/supabase.js`) | done | Reads `VITE_SUPABASE_*` env vars |
| F-04 | Folder structure (`components`, `pages`, `lib`, `hooks`) | done | Placeholder `.gitkeep` files |
| F-05 | Database schema (goals + contributions) | done | SQL provided; run in Supabase editor |
| F-06 | `device_id` generation & persistence | done | `src/lib/device.js` — **legacy:** used for `claim_device_data` on sign-in only |
| F-07 | Goals CRUD UI | done | `GoalForm` modal + `GoalCard` + Dashboard |
| F-08 | Contributions UI | done | `AddMoneyModal`, expandable list on card |
| F-09 | Progress display | done | Bar, %, saved/remaining, on-track badge |
| F-10 | Routing (`react-router-dom`) | done | `/` → `Dashboard` |
| F-11 | Priority / category filters | deferred | Post-MVP. Goal **sort** shipped as F-168 (session 89); filters still deferred |
| F-12 | Data export / import | done | `backup.js`, header Download/Upload, `ImportBackupModal`; merge or replace |
| F-13 | Supabase data layer | done | `goals.js`, `contributions.js`, `useGoals` |
| F-14 | Dashboard page | done | Summary, FAB, grid, skeleton, empty state |
| F-15 | Add money flow | done | Modal, celebration on 100%+, contribution delete |
| F-16 | App polish | done | Theme, toasts, PWA manifest, 44px targets |
| F-17 | Per-goal currency (INR / USD) | done | Chips in form; `formatCurrency(amount, code)` |
| F-18 | Per-goal color palette | done | 6 palettes; card border + progress bar |
| F-19 | Chip-based GoalForm fields | done | Priority, category, currency, color chips |
| F-20 | Vercel production deployment | done | [savings-tracker-azure.vercel.app](https://savings-tracker-azure.vercel.app); `vercel.json` SPA rewrite |
| F-21 | Git repository (local) | done | 2 commits on `master`; no remote yet |
| F-22 | GitHub + Vercel Git integration | planned | Requires GitHub repo + dashboard connect |
| F-23 | Custom domain on Vercel | deferred | Optional; default `*.vercel.app` works |
| F-24 | Goal detail modal | done | Card click → `GoalDetailModal` |
| F-25 | GoalCard action polish | done | Icon-only edit/delete (red delete); on-track badge by priority |
| F-26 | Supabase Auth (email/password) | done | `LoginPage`, `AuthContext`, `user_id` scoping, sign out |
| F-27 | Cross-browser sync via account | done | Same login = same goals; no import required for normal use |
| F-28 | `add_auth.sql` migration | planned | **User must run** in Supabase SQL editor + enable Email provider |
| F-29 | Google OAuth sign-in | done | `signInWithGoogle`, Continue with Google on `LoginPage`; requires Supabase + Google Cloud setup |
| F-30 | Google provider dashboard setup | planned | **User must enable** Google in Supabase; OAuth client + redirect URLs |
| F-31 | Overall progress pie chart | done | `ProgressPieChart.jsx` in Dashboard summary |
| F-32 | Account label in header | superseded | Moved to Settings → Account section (Phase 2); was in Goals header |
| F-33 | Auth-ready data gate | done | `authReady` in `AuthContext`; `useGoals` waits for claim to finish |
| F-34 | Mobile sync empty-state guidance | done | Explains same-account rule + import backup fallback |
| F-35 | Contribution SELECT RLS fix (SQL) | planned | **User may run** `fix_contribution_select_rls.sql` if goals show without amounts |
| F-36 | Bottom navigation (4 tabs) | superseded | Was Goals, Activity, Summary, Settings; now 3 tabs (Summary merged into Goals) |
| F-37 | Bank accounts (ledger) | done | `accounts` table, opening balance + computed balance RPC |
| F-38 | Expense/income tracking | done | `transactions` table; categories per user |
| F-39 | Transfers between accounts | done | `create_transfer()` RPC; same-currency only |
| F-40 | Monthly summary | done | Income, expenses, net, savings rate; horizontal category bars on Goals tab |
| F-41 | Settings page | done | Profile, preferences, accounts, categories, data, sign out |
| F-42 | `phase2_finance.sql` migration | planned | **User must run** in Supabase SQL Editor |
| F-43 | Backup v2 (goals + finance) | done | `fetchFullBackupData`; v1 import backward compatible |
| F-44 | App-level data cache (`AppDataProvider`) | done | Bootstrap once; keyed transaction cache; mutation helpers |
| F-45 | Persistent tabs (no unmount on nav) | done | `PersistentTabs`; scroll/state preserved per tab |
| F-46 | Stale-while-revalidate loading | done | Skeletons only when cache empty; no flash on tab switch |
| F-47 | Summary on Goals tab | done | `SummarySection` in `Dashboard`; `/summary` → `/goals` |
| F-48 | Activity month URL sync | done | `?month=YYYY-MM` on `/goals` (was `/transactions`; session 56 redirect) |
| F-49 | INR→USD on goal contributions | done | `exchangeRate.js`, `AddMoneyModal` conversion when goal is USD |
| F-50 | Rupee app + nav icon | done | Lucide `IndianRupee`; `icon-source.svg`, `favicon.svg`, `RupeeIcon` |
| F-51 | Horizontal category breakdown chart | done | Stacked bar + per-category bars in `CategoryBreakdownChart` |
| F-52 | Category summary dedupe grouping | done | `monthlySummary.js` uses `categoryDedupeKey` + embedded `tx.category` |
| F-53 | Fast category load (Settings) | done | No prune on refresh; parallel bootstrap; background prune once |
| F-54 | Balance refresh after transactions | done | `refreshAccounts()` in `runTransactionsMutation` |
| F-55 | Mobile FAB tap reliability | done | `z-[60]`, `isTabActive`, install prompt pointer-events fix |
| F-56 | Financial masking removed | done | Deleted `RevealableMoney`; all amounts visible |
| F-57 | 3-tab bottom nav | done | Goals · Activity · Settings (Summary tab removed) |
| F-58 | PWA icon generation script | done | `npm run generate-icons` (`scripts/generate-pwa-icons.mjs`) |
| F-59 | Shared modal shell (`ModalShell`) | done | Overlay, backdrop, escape; used by all finance/goal modals |
| F-60 | Mobile body scroll lock for modals | done | `useBodyScrollLock` — fixed body + ref-count + touchmove guard |
| F-61 | Modal internal scroll regions | done | `.modal-panel` / `.modal-scroll`; CTA taps don't scroll page behind |
| F-62 | Settings inline preferences | done | Currency/month on one row; icon toggles; email-only account |
| F-63 | Category chips in Settings | done | Colored chips + padding on Expense/Income tabs |
| F-64 | Bottom nav autohide in forms | done | `ShellChromeProvider`; `hideBottomNav` on Goal/Transaction forms |
| F-65 | Lucide rupee icon (app + PWA) | done | `IndianRupee`; `icon-source.svg` stroke art; deleted `rupeeMark.jsx` |
| F-66 | Summary total balance | done | **Superseded labels:** was “Net”; now **Total balance** = sum of active account balances per currency |
| F-67 | PWA cold-start tab routing | done | `App.jsx` redirects; `PersistentTabs` fallback to `/goals` |
| F-68 | Income tx → goal contribution | done | Optional goal chips in `TransactionForm`; `transactionGoal.js` |
| F-69 | Savings expense category | done | `is_savings` flag; excluded from spending summary; migration applied on prod Supabase |
| F-70 | One-time Net balance offset (₹15k) | superseded | Removed session 29; was localStorage then profile `net_balance_adjustment_inr` |
| F-71 | Expense tx → goal contribution | done | Same optional goal chips as income; note `From expense transaction` |
| F-72 | Savings rate in summary | superseded | Removed from UI session 31; still computed in `monthlySummary.js` if needed later |
| F-73 | Goals separate in summary | done | **Goals** column + “Goals this month” list; **Savings** = category savings only |
| F-74 | Total balance matches Settings | done | Summary total = sum of `get_account_balances()` per currency (not balances − expenses) |
| F-75 | Spending-by-category bar charts | superseded | Was vertical bars (session 32); **pie chart** session 57 — see F-107 |
| F-76 | Category budgets | done | `categories.monthly_budget`; chart budget/over-budget in Summary **Monthly** tab (session 34); Settings UI removed session 65; Overall tab hides budget lines (session 66) |
| F-77 | Summary scoped to default currency | done | `preferredCurrency` in `groupSummariesByCurrency`; summary + balance list use `profile.default_currency` (session 37) |
| F-77 deploy | Summary default currency live | done | Production `dpl_3vXo8iDvn63rboSRJ5ZLwWY5DMrT` (session 37 deploy) |
| F-78 | Goal save resilience | done | Two-query load; optimistic merge; contribution RLS backfill (session 38) |
| F-79 | Activity edit modal stable | done | Modal portal + tab route lock; inactive tabs not `display:none` (session 39) |
| F-80 | Tx → cross-currency goal | done | INR↔USD FX fallback; zero-amount guard; preserve contributions on refresh (session 39) |
| F-81 | Desktop sidebar navigation | done | `SidebarNav` lg+; `BottomNav` mobile-only (session 40) |
| F-82 | Desktop multi-column layouts | done | Goals 2-col, Activity filter rail, Settings grid (session 40) |
| F-83 | Desktop header actions | done | New goal / Add transaction in `PageHeader` on lg+; FABs mobile-only (session 40) |
| F-84 | Category chart sidebar containment | superseded | `compact` prop removed — chart only on Summary tab (session 57) |
| F-85 | In-app tab switch stability | done | `PersistentTabs` no `h-0`; tx stale-while-revalidate cache (session 41) |
| F-86 | Browser tab / focus stability | done | Silent `TOKEN_REFRESHED`; `clearAll` on sign-out only; hooks keep cache (session 42) |
| F-87 | Net worth tracker | removed | Was on Activity Overview (session 43); removed session 46 — full-ledger fetch slow/buggy |
| F-88 | Month-over-month insights | removed | Was `InsightCards` on Activity Overview (session 43); removed session 46 |
| F-89 | Goal forecasting | done | `getForecast()` — pace from last 3 months; est. completion on `GoalCard` (session 43) |
| F-90 | Activity search & filters | done | Text search, account filter, amount range; client-side on loaded month (session 43) |
| F-91 | Full transaction history cache | removed | `loadHistory` / `useTransactionHistory` (session 43); removed with overview session 46 |
| F-92 | Goals progress bars in summary | done | Originally sidebar in `SummarySection` (session 44); **moved to Dashboard main column** with days left + modal (session 48, F-99) |
| F-93 | Transaction add reliability | done | Optimistic cache merge; period-based invalidation; form category reset; filter/month auto-adjust (session 45) |
| F-94 | Tx cache key UUID safety | done | `|` delimiter + `parseTransactionsCacheKey` (session 46) |
| F-95 | Sub-categories | done | `parent_id` + tree on `/settings/categories` (session 47) |
| F-96 | Deletable categories (no defaults) | done | No auto-seed; delete all/any; starter pack optional (session 47) |
| F-97 | Recurring transactions | done | Auto-post + pause/skip; `/settings/recurring` (session 47) |
| F-98 | Bank icons on accounts | done | ICICI/SBI/HDFC/Axis on `AccountCard` (session 47) |
| F-99 | Goals list with days left + detail modal | superseded | Was `GoalsProgressBars` on Goals tab (session 48); **session 65:** `GoalCard` compact grid + `GoalDetailModal` on click |
| F-100 | Daily recurring frequency | done | `daily` in `recurringTransactions.js` + `add_recurring_daily_frequency.sql` (session 49); **session 62:** `normalizeRecurringSchedule()`, idempotent migration `DO` block, interval unit in form |
| F-101 | Activity pagination | done | 10/50/100 per page on filtered month list (session 50); **session 64:** pagination bar bottom only |
| F-102 | Inline tx Edit/Delete | done | Icon `Pencil`/`Trash2` on row (session 64); was text buttons (session 50) |
| F-103 | Horizontal category chips | done | `CategoryTreeManager` flex-wrap groups (session 51) |
| F-104 | Merged Home tab (goals + activity) | superseded | `HomePage.jsx`; `TransactionsPage` `embedded` mode (session 56); **session 63:** separate Goals + Activity tabs restored |
| F-105 | Summary tab (charts page) | done | `SummaryPage.jsx` at `/summary`; `SummarySection` charts-only (session 56) |
| F-106 | Full-width spending chart | done | `CategoryBreakdownChart` `large` on Summary page (sessions 53–54) |
| F-107 | Spending-by-category pie chart | superseded | SVG pie in `CategoryBreakdownChart` (session 57); **session 67:** heatmap tiles replace pie/donut — F-129 |
| F-108 | Chart customization (settings gear) | done | Sort tiles via `chartPreferences.js` (session 58); **session 67:** pie/donut/size removed; **session 68:** category list toggle removed — sort only |
| F-109 | Slice hover tooltip | done | Rich tooltip on hover/focus; dim other slices (session 60) |
| F-110 | Resizable spending chart | superseded | Drag handle + settings slider session 61; **session 67:** removed with heatmap |
| F-111 | Summary income list removed | done | “Income by category” card removed; Income total remains in stat grid (session 61) |
| F-112 | Separate Goals + Activity tabs | done | 4-tab nav: Goals `/goals`, Activity `/transactions`, Summary, Settings (session 63) |
| F-113 | All goals visible regardless of currency | done | Removed `preferredCurrency` filter from `GoalsProgressBars` (session 63) |
| F-114 | Transaction category snapshots | done | `category_name`/`color`/`is_savings` on tx; freeze before category delete; `transactionCategory.js` (session 63) |
| F-115 | Activity table column alignment | done | `TRANSACTION_TABLE_GRID` + `TransactionTableHeader` (session 64) |
| F-116 | Activity tx icon actions | done | Edit/delete as `btn-icon` Pencil/Trash2 (session 64) |
| F-117 | GoalCard grid on Goals tab | done | Responsive grid up to 6 cols; `compact` GoalCard (session 65) |
| F-118 | GoalCard days-left header | done | Days left top-right; no track-status badge or end-date row on cards (session 65) |
| F-119 | New goal CTA below cards | done | Dashed full-width button under grid; no header/FAB create (session 65) |
| F-120 | Summary first nav tab | done | Nav order Summary · Goals · Activity · Settings; `/` → `/summary`; PWA `start_url` (session 65) |
| F-121 | Activity full-width table | done | Filters above list; table spans full `page-container` width (session 65) |
| F-122 | Activity chip-only filters | done | Type chips only; no search/account/amount filters (session 65) |
| F-123 | Activity nav rupee icon | done | `RupeeIcon` on Activity tab in bottom + sidebar nav (session 65) |
| F-124 | Flat category chips in tx forms | done | Single wrap row in `TransactionForm` + `RecurringTransactionForm`; `categoryChipLabel()` (session 65) |
| F-125 | Settings vertical layout | done | Single-column sections; no 2-col grid (session 65) |
| F-126 | Settings Budgets UI removed | done | `BudgetManager` no longer on Settings page; DB/chart budgets retained (session 65) |
| F-127 | Summary Overall / Monthly tabs | done | Segmented toggle in `SummarySection`; default Overall (session 66) |
| F-128 | All-time summary data | done | `useTransactions({ allTime: true })`; lifetime goal contributions; no budget lines on Overall chart (session 66) |
| F-173 | Frequent categories row on Add transaction | done | Up to **12** (was 6, raised session 94) categories used ≥ 2× in the last 90 days, most-used first, above "Save to a goal"; they also stay in their groups. `getCategoryUsage` (bounded) + `buildFrequentCategories`; Add only, not edit/transfer (session 92) |
| F-174 | Ledger **Savings** filter chip | done | All · Expense · **Savings** · Income · Transfer. Savings = expenses in a savings category or linked to a goal (`isSavingsExpense`); **Expense now excludes them**, matching the Month summary. Both read the `expense` cache slot, so no extra query (session 96) |
| F-176 | Bottom bar Money · + · Health · More | done | Money returns to the last money tab (default `/summary`); + opens the Add sheet; More = Settings. Replaces the four money tabs in the bar (they stay in the top segmented tabs) (session 98) |
| F-177 | Add sheet (+) | done | Expense / Income / Transfer open the form with that type preselected (`initialType`). Health actions are phase 2 (session 98) |
| F-178 | Health: Today, Daily stats, Activities, Activity detail, Progress | done | Phase 1 of the "Personal tracker" design, summary data only. Missing data shown as "Not synced yet" / "Not sent by Garmin", never faked (session 98) |
| F-179 | Garmin sync screen + partial syncs + history import | done | `/health/sync`; per-dataset status, 10-entry log, key-expiry warning (14 days), auto-sync interval per device. Detail columns need `add_health_sync_details.sql` (session 98). **Update 2026-12-14:** migration applied; real sync "All caught up" and numbers match Garmin Connect |
| F-180 | Health phase 2: fitness goals, Log weight, manual workout | done | Session 99. Goals tab, New goal sheet, + sheet Health group, Today Goals card, Daily stats Weight tile, manual workout edit / delete. Needs `add_health_goals_weight.sql`. Pace goals moved to F-181 |
| F-181 | Activity FIT files: map, splits, HR zones, best efforts, pace goals | planned | User chose "summary now, FIT later" (session 98); pace goals wait for this (session 99) |
| F-182 | Remove the money section; app becomes Health Tracker | done | Session 100. Every money feature above (goals, transactions, categories, budgets, recurring, net worth, balances, backup, currency, Month summary) is **removed from the app** — rows kept for history. Data stays in Supabase |
| F-175 | Garmin connection (beta) | done | Settings → Health → **Garmin (beta)** (`/settings/health`, `HealthBetaPage`). First server code: `api/garmin/sync.js` swaps the user's Garmin **Personal API key** (Vercel env `GARMIN_PERSONAL_API_KEY`) for a 24 h token, pulls daily summary / sleep / HRV / activities, and upserts into `health_daily` / `health_workouts` / `health_sync_state` with the caller's JWT (RLS applies, no service-role key). First sync = 30 days; later syncs re-fetch from the last synced day. Auto-sync on open after 6 h + **Sync now**. `?probe=1` reports endpoint status + field names only. **Blocked on:** migration `add_health_tables.sql`, the key in Vercel, and a probe run to confirm Garmin's paths (session 97). **Update session 98:** migration and key done; page superseded by F-178/F-179 |
| F-172 | Goals as categories in the Add transaction picker | done | Expense picker = "Save to a goal" chips + "Or a category"; a goal pick stands in for the category and is filed under the goal's savings category on save (`ensureGoalCategory`); live "40% → 45%" preview. **Supersedes F-139's** separate goal row for expenses (income keeps an optional one) (session 91) |
| F-171 | Merged mobile top bar | done | `PageHeader` + `SegmentedTabs` in one row below `lg`: active tab = page title (21px), others 13px and swipeable, actions on the right, sr-only h1. ~110px → 56–58px. **Supersedes** the two-row header + 11px segmented pills (session 90) |
| F-170 | Pastel category chips, 12 colours | done | Every chip tinted in its pastel; selected = deeper shade + ring + ✓. Six new category colours behind optional `add_more_category_colors.sql` with automatic base fallback; goals/accounts stay on 6 (session 90) |
| F-169 | Summary hero, movers, income list | done | Headline **Net this month** (income − spent, `cashFlow`) + **savings rate**; `CategoryMovers` (top 3 by absolute change, new/gone included, tap → transactions); collapsed income-by-category; collapsed Balances; "To goals" cell → "Saved" (session 89) |
| F-168 | Goals list: completed, sort, header CTA, pace | done | Collapsed **Completed** section (derived `saved ≥ target`); sort Deadline/Progress/Priority/Name (localStorage); **New goal** in header; one-line pace on cards — **updates** the 2026-07-04 "no track badge" and "New goal CTA below grid" decisions (session 89) |
| F-167 | Goal detail cleanup | done | Six facts once each incl. Forecast; funding bars carry values (k/L/Cr) and quote the forecast pace; paper/ink tokens (session 89) |
| F-166 | Category icon picker | done | Settings › Categories: tap a chip → 51-icon grid (44px cells) → `updateCategory({ icon })`; add forms pre-fill from the name; all 6 colours (session 89) |
| F-165 | Category icons everywhere | done | `lib/categoryIcons.js` + `CategoryIcon`; stored `categories.icon` (existing column, no migration) else name default. Rows, Today, tiles, sparklines, breakdowns, modal, recurring list, goals (session 89) |
| F-164 | 44px category chips | done | Shared `CategoryChip` (icon + name, `min-h-11`) in Log sheet + recurring form; Goal/Date/Repeat/frequency chips also 44px; dark-mode palette tints (session 89). **Refines F-124** |
| F-163 | Category comparatives | done | Per-category vs previous period (honours the Compare with setting), budget on the chart face rather than hover-only, and persistent share of total. `joinCategoryComparison` keeps categories present in only one period, flagged new/gone (session 88) |
| F-162 | Per-category sparklines | done | `CategorySparklines` — small multiples, one row per category, hand-rolled SVG. Single-data-point rows render a dot rather than an empty line (session 88) |
| F-161 | Real category heatmap (day × category) | done | `CategoryHeatmap` — rows = categories, columns = days, cell darkness = spend from a **sequential single hue**; identity comes from the row label. Chart-type switcher (Tiles / Heatmap / Trends) in the existing settings popover. **Refines F-129**, which called the flex-tile mosaic a heatmap (session 88) |
| F-129 | Category spending heatmap | superseded | The flex tiles were never a heatmap — they encoded identity by hue and magnitude by alpha, and flexbox only approximates area. Kept as the "Tiles" mode; **see F-161** for the real one (session 88) | Flex tiles in `CategoryBreakdownChart`; intensity by relative spend; replaces pie/donut (session 67) |
| F-130 | Heatmap category transactions modal | done | Click tile → `CategoryTransactionsModal`; 10/page pagination; filtered by category dedupe key + currency (session 68) |
| F-131 | Activity without snapshot migration | done | `isMissingSnapshotColumnError()` + retry without snapshot columns; tx cache `loaded` flag (session 70) |
| F-132 | Savings/goal Activity row highlight | done | Light green row for savings-category or goal-linked txs (session 72) |
| F-133 | Goal-tagged tx excluded from category Savings | done | `countsAsCategorySavings()`; `goal_id` + `source_transaction_id` link (session 72) |
| F-134 | Delete tx removes linked goal contribution | done | `deleteContributionsForTransaction()` before tx delete; goals refresh (session 74) |
| F-135 | Bundle splitting + route code splitting | done | `vite.config.js` manual chunks; `lazy()` routes/modals; idle prefetch in `PersistentTabs`; asset cache headers in `vercel.json` (session 75) |
| F-136 | Summary + Activity first-paint fixes | done | Default tab and its chart eager again; mount-time tx fetch keyed on `cacheKey`; in-flight request de-dup in `AppDataContext` (session 76) |
| F-137 | Add transaction modal layout | done | Save in modal header next to Close; category chips in horizontal scrollable rows via `categoryRows` (session 77) |
| F-138 | Add money works without goal-category migration | done | `ensureGoalCategory()` null tolerated; tx written with `category_id: null` plus `goal_id` + contribution (session 78) |
| F-139 | Explicit goal picker in transaction modal | done | "Add to goal (optional)" chips write `goal_id` directly; `effectiveGoal` prefers explicit pick over category-implied goal (session 78) |
| F-140 | Add-to-goal appears in Activity cache | done | Merge overall keys; invalidate month+overall after create; snapshot goal label; pass profile `monthStartDay` (session 79) |
| F-141 | Paper-and-ink design system | done | Outfit / DM Sans / DM Mono webfonts; `.n` tabular-figure class; `paper`/`ink`/`accent`/`positive`/`negative` Tailwind tokens (session 81) |
| F-142 | Mobile top segmented tabs | done | `SegmentedTabs` (Month/Goals/Ledger/More) replaces `BottomNav`; artboard 1e (session 81) |
| F-143 | Goals split: In progress / Not started | done | Unfunded goals collapse to a plain list instead of empty cards padding the grid (session 81) |
| F-144 | Summary balance card + per-day sparkline | done | Balance headline; spend bucketed from `transactions` by day and currency, today highlighted; Spent/In/To goals row. ~~Drops the separate `categorySavings` figure~~ — **superseded session 82:** third cell is now combined **Savings** (`savings`) with the split in `SavingsBreakdownList` |
| F-145 | Settings as a plain list | done | `SettingsSection`/`SettingsRow` hairline-ruled, no cards-in-cards; artboard 1f (session 81) |
| F-146 | Desktop redesign (1a/1b Safe or 1c/1d Radical) | deferred | Canvas offers two competing directions for the same screens; direction not chosen (session 81) |
| F-148 | Combined Savings + category/goal breakdown on Summary | done | Third balance cell shows `savings` (= `categorySavings` + `goalSavings`, disjoint); `SavingsBreakdownList` splits it into **By category** (`bySavingsCategory`) and **To goals** (`byGoalSavings`), each with its own subtotal. Works unchanged in Monthly and Overall (session 82) |
| F-155 | Ledger spent-by-day chart + day net | done | `SpentByDayChart` above the list, plus a signed net on each day header (`dayNet`). Day grouping already existed. Reads the cached month only. Artboard 1e (session 86) |
| F-154 | Goal detail funding-by-month | done | `FundingByMonth` — six months of contributions with an average, bucketed from the contributions already loaded with the goal. Artboard 1d (session 86) |
| F-153 | Goals aggregate header | done | `GoalsOverviewHeader` — percent, saved of target, funded/not-started counts, per currency. Artboard 1c (session 86) |
| F-158 | Dark mode (Light / Dark / Auto) | done | CSS-variable neutral inversion rather than a utility migration — `darkMode: 'class'`, channel-triple variables, `.dark` overrides, pre-paint script in `index.html` so there is no light flash. `white` left literal; 27 `bg-white` → `bg-surface`. Artboard 1g Appearance (session 87) |
| F-159 | Compare with (last month / last year) | done | `displayPreferences` (localStorage) drives `prevPeriod` in `SummarySection`; still one bounded month query either way. Artboard 1g (session 87) |
| F-160 | Log sheet additive parts | done | Today / Yesterday / Pick date chips, `Name · ₹X left` account hint, compact `↻ Repeat` toggle. **Wizard kept** — F-141 not reversed. Artboard 1f (session 87) |
| F-156 | Log sheet redesign (1f) | superseded | Superseded by **F-160**: the additive parts were taken and the two-step wizard kept, at the user's direction. The single-step sheet is not built (session 87) | Artboard is a single-step sheet; the app's form is a deliberate two-step wizard (**F-141**, session 80). Raised with the user rather than reversed — awaiting a decision (session 86) |
| F-157 | Settings Appearance / dark mode (1g) | superseded | Delivered as **F-158** (session 87). Original note: Artboard adds Light/Dark/Auto. The app has no dark mode and `tailwind.config.js` no dark palette — a feature in its own right, not a restyle. Settings was already converted in F-145 (session 86) |
| F-152 | Net worth composition + vs-previous badge | done | `NetWorthComposition` (Assets / Personal / Owed band, "Only X is spendable today", 6-month spark) and a "▲ x% vs <month>" badge on the headline. Both read `net_worth_snapshots`, which already existed — no new data. Artboard 1h (session 85) |
| F-151 | Overview month-over-month deltas | done | `DeltaBadge` on Spent / Income / To goals. Spending more is warm, earning or saving more is green. Needs a second **month-scoped** query, gated until after the visible month paints. Artboard 1a (session 85) |
| F-150 | Bottom quick-nav bar with centre Add | done | `BottomNav` rewritten in paper-and-ink: Month / Worth / raised + / Ledger, `h-[4.5rem]`, `z-40`, `aria-label="Quick navigation"`. Retires the Ledger FAB (and its `z-[60]`-above-modal bug). Reconnects `bottomNavHidden`, which had five producers and zero consumers since session 81. **Partially supersedes F-142** — `SegmentedTabs` stays for full navigation (session 84) |
| F-149 | Net worth tab (assets, liabilities, target) | done | Fifth tab `/worth`. `holdings` table for what the ledger cannot see + live `accounts` for liquid/credit. Pure `netWorth.js`; monthly `net_worth_snapshots` (capped 24) instead of F-87's ledger replay; per-holding `excluded_from_target`; quantity x unit price; contribution plan with actual-vs-plan from cached transactions only. Degrades to accounts-only without the migration (session 83) |
| F-147 | "Today" ledger rows on Month screen | done | `TodayList` — coloured category dot + name + signed amount, plus a net figure. Reads only the month already in the context cache; transfers excluded. Artboard 1a of the Goal Tracker Mobile redesign (session 85) |
| F-141 | Two-step add transaction (keypad → details) | done | Step 1 amount keypad; step 2 wrapping categories/goals; no default goal; edit stays single form (session 80) |
| F-142 | Recurring checkbox on add transaction | done | Optional Daily/Weekly/Monthly/Yearly (default monthly); creates ledger tx + recurring rule (session 80) |

## Backlog ideas

- Dark mode toggle
- Goal completion celebration / badge — **partial:** `Celebration` component on 100%+ contribution
- Recurring contribution reminders (requires notifications — likely out of scope)
- Charts (monthly savings trend) — **partial:** Summary tab has category **heatmap** (session 67; was pie session 57)
- Dashboard sort/filter (deadline, priority, %) — was in early dashboard spec; not in current UI
- More currencies beyond INR/USD
- Custom category (free text) in addition to chips

### Candidate features (2026-06-16 brainstorm — not committed)

- Spending/income trend chart (multi-month) — low effort, no schema change
- Recurring transactions (rent/salary/SIP) — needs new table + due-date logic
- Goal forecasting (projected completion date / required monthly) — computation only
- Month-over-month insight cards; savings streaks; top movers
- Net worth over time (monthly balance snapshots)
- Activity search & filters; split transaction; quick-add presets; receipt photo
- Round-up saving; goal milestones (25/50/75%); deadlines & reminders
- Offline support; Web Push reminders; CSV export/import
- Shared/household goals; bank statement import; AI auto-categorization
- ~~Category budgets — deferred (session 33)~~ **implemented session 34 (F-76)**
- Budget follow-ups: month-to-month rollover, income-category targets, near-cap push notifications

### Candidate features — status after session 43–44 (append-only)

| Idea | Status |
|------|--------|
| Goal forecasting | **Done** — F-89, session 43 |
| Month-over-month insight cards | **Done** — F-88, session 43 |
| Net worth over time | **Done** — F-87, session 43 (ledger reconstruction, not snapshots) |
| Activity search & filters | **Done** — F-90, session 43 |
| Recurring transactions | **Done** — F-97, session 47 |
| Spending/income trend chart | **Partial** — net worth timeline on Activity |
| Dashboard sort/filter | Still not in UI |

### Candidate features — status after session 47 (append-only)

| Idea | Status |
|------|--------|
| Spending/income trend chart | **Removed** — Activity overview (net worth timeline) removed session 46; no replacement chart |
| Sub-categories | **Done** — F-95 |
| Recurring transactions | **Done** — F-97 (was deferred session 43) |

### Candidate features — status after session 48–52 (append-only)

| Idea | Status |
|------|--------|
| Goals detail modal (not inline cards) | **Done** — F-99 |
| Daily recurring | **Done** — F-100 |
| Activity pagination | **Done** — F-101 |

### Candidate features — status after session 53–56 (append-only)

| Idea | Status |
|------|--------|
| Full-width category chart | **Done** — F-106 on Summary tab |
| Merged goals + activity tab | **Done** — F-104 |
| Separate charts/summary page | **Done** — F-105 |
| Category pie chart | **Done** — F-107, session 57 |
| Chart settings menu | **Done** — F-108, session 58 |
| Slice hover tooltip | **Done** — F-109, session 60 (deploy pending) |
| Resizable chart | **Done** — F-110, session 61 (deploy pending) |

### Candidate features — status after session 62 (append-only)

| Idea | Status |
|------|--------|
| Daily recurring migration hardening | **Done** — idempotent SQL + app error hint (session 62) |
| Phase 2 finance app on git `master` | **Done** — commit `f912255` (session 62); push pending remote |

### Candidate features — status after session 63 (append-only)

| Idea | Status |
|------|--------|
| Separate Goals and Activity tabs | **Done** — F-112; 4-tab nav restored (session 63) |
| Show all-currency goals on Goals tab | **Done** — F-113; removed `preferredCurrency` filter (session 63) |
| Frozen category labels on transactions | **Done** — F-114; snapshot columns + `resolveTransactionCategory()` (session 63) |

### Candidate features — status after session 64 (append-only)

| Idea | Status |
|------|--------|
| Activity pagination bottom only | **Done** — F-101 note update (session 64) |
| Aligned Activity table columns | **Done** — F-115 (session 64) |
| Icon edit/delete on tx rows | **Done** — F-116 (session 64) |

### Candidate features — status after session 65 (append-only)

| Idea | Status |
|------|--------|
| GoalCard grid on Goals tab | **Done** — F-117 (session 65) |
| Summary as first nav tab | **Done** — F-120 (session 65) |
| Activity full-width table | **Done** — F-121 (session 65) |
| Activity chip-only filters | **Done** — F-122 (session 65) |
| Settings budgets UI removed | **Done** — F-126 (session 65) |

### Candidate features — status after session 66 (append-only)

| Idea | Status |
|------|--------|
| Summary Overall vs Monthly toggle | **Done** — F-127 (session 66) |
| All-time summary stats + chart | **Done** — F-128 (session 66) |

### Candidate features — status after session 67 (append-only)

| Idea | Status |
|------|--------|
| Category spending heatmap | **Done** — F-129 (session 67) |

### Candidate features — status after session 68 (append-only)

| Idea | Status |
|------|--------|
| Heatmap tile → transaction modal | **Done** — F-130 (session 68) |
| Category list below heatmap | **Removed** — heatmap-only chart (session 68) |

### Candidate features — status after session 69 (append-only)

| Idea | Status |
|------|--------|
| Production deploy (heatmap bundle) | **Done** — `dpl_7xNLvAb4tVxRCePmp1A88cM7S9hV` (session 69) |
| GitHub remote configured | **Done** — `origin` → `Savings-Tracker-WebApp` (session 69); push pending auth |

### Candidate features — status after session 70 (append-only)

| Idea | Status |
|------|--------|
| Activity page snapshot migration fallback | **Done** — F-131 (session 70) |

### Candidate features — status after session 71 (append-only)

| Idea | Status |
|------|--------|
| Production deploy (Activity fix) | **Done** — `dpl_9Vx2e5VejXN4teqtWqYvvogPKu56` (session 71) |

### Candidate features — status after session 72 (append-only)

| Idea | Status |
|------|--------|
| Savings/goal green rows on Activity | **Done** — F-132 (session 72) |
| No double count savings + goal on same tx | **Done** — F-133 (session 72) |

### Candidate features — status after session 73 (append-only)

| Idea | Status |
|------|--------|
| Production deploy (savings/goal highlight) | **Done** — `dpl_9aLjkrW34G3jPFw9j4drawmRLGcx` (session 73) |

### Candidate features — status after session 74 (append-only)

| Idea | Status |
|------|--------|
| Goal sync on transaction delete | **Done** — F-134 (session 74) |

### Candidate features — status after sessions 75–78 (append-only)

| Idea | Status |
|------|--------|
| Performance / bundle optimization pass | **Done** — F-135 (session 75); deployed `dpl_Cw75nJLjSKD9qxSM1BsCshFfup7c` |
| Summary + Activity first-paint regressions | **Done** — F-136 (session 76); deployed `dpl_ADKB9G2PiKnoRB9gSQg1xdzDJNcQ` |
| Add transaction modal layout (horizontal chips, Save top-right) | **Done** — F-137 (session 77); deployed `dpl_4XwD9zKTXek2f6xQuqdBwob3LAQ6` |
| Goal contribution without goal-category migration | **Done** — F-138 (session 78); deployed `dpl_CP8Ma31JRgHr3G1zFGmqJEuBgvLo` |
| Explicit goal picker on transaction form | **Done** — F-139 (session 78); deployed `dpl_CP8Ma31JRgHr3G1zFGmqJEuBgvLo` |
| Paste-a-bank-SMS quick add | **Planned** — parser + prefill sheet scoped in session 77; iPhone cannot grant SMS read to a web app, so input is paste / clipboard / iOS Shortcuts only |
| Mount `BudgetManager` in Settings | **Planned** — component exists, not rendered anywhere since F-126 |
| Surface `savingsRate` on Summary | **Done** — F-169 (session 89) |
| CSV export | **Planned** — extend `backup.js` |
| Debt payoff mode for credit accounts | **Deferred** — needs `apr` / `min_payment` migration |
| Recurring processing via Supabase Edge Function + `pg_cron` | **Deferred** — currently posts on app open |

### Candidate features — status after sessions 79–80 (append-only)

| Idea | Status |
|------|--------|
| Add-to-goal missing from Activity | **Done** — F-140 (session 79); deployed `dpl_FjzAXxKSDgG3cfKUMf9G5pQ6ZZJb` |
| Two-step add transaction journey | **Done** — F-141 (session 80); deployed `dpl_8dmxQz1Gv8bRBauLzGDKxEFhqVRU` |
| Recurring from add-transaction flow | **Done** — F-142 (session 80); same deploy |
| Horizontal scrolling category chips in add-tx | **Superseded** — wrapping chips in two-step details (session 80) |
| Category-implied goal on submit | **Superseded** — explicit goal only (session 80) |
