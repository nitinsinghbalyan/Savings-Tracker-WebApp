# Test Cases

**Last updated:** 2026-12-15 (v0.50)

## Setup

| Step | Action |
|------|--------|
| 1 | Copy `.env` placeholders with real Supabase URL and anon key |
| 2 | Run goals/contributions SQL in Supabase SQL editor |
| 3 | Run `supabase/add_currency_color.sql` for currency + color columns |
| 4 | `npm install` then `npm.cmd run dev` (or `.\dev.cmd` on Windows) |
| 5 | For production: confirm `VITE_SUPABASE_*` set in Vercel project env |
| 6 | Run `supabase/add_auth.sql`; enable Email + **Google** providers in Supabase Auth |
| 7 | Configure Google OAuth redirect URLs (localhost + Vercel production URL) |
| 8 | Run `supabase/phase2_finance.sql` for accounts, categories, transactions, settings |

---

## Infrastructure

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-01 | Dev server starts | Run `npm run dev` | Vite ready on localhost:5173 | pass | 2026-06-14 |
| TC-02 | Tailwind loads | Inspect page / use utility class | Tailwind styles apply | not-run | |
| TC-03 | Supabase client init | Import `supabase` with valid `.env` | No throw on import | not-run | |

---

## Device ID (planned) — superseded

_See **Device ID (legacy — pre-auth)** below. Original pre-auth tests retained for history._

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-10 | First visit generates ID | Clear localStorage, load app | `device_id` stored in localStorage | not-run | |
| TC-11 | Return visit reuses ID | Reload page | Same `device_id` as before | not-run | |

---

## Goals (planned — original checklist)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-20 | Create goal | Submit form with name + target | Row in `goals` with correct `device_id` | not-run | |
| TC-21 | List goals | Open goals page | Only current device’s goals shown | not-run | |
| TC-22 | Edit goal | Change name/target | Row updated in DB | not-run | |
| TC-23 | Delete goal | Delete a goal | Row removed; contributions cascade | not-run | |
| TC-24 | Priority validation | Set priority to invalid value | DB check constraint rejects (if sent) | not-run | |

---

## Goals (implemented — additional verify)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-25 | Priority chips | Select High/Medium/Low | Saved as `high`/`medium`/`low` | not-run | |
| TC-26 | Currency chips | Create INR and USD goals | Amounts display in correct symbol | not-run | |
| TC-27 | Color palette | Pick rose/emerald | Card border + bar match palette | not-run | |
| TC-28 | Category chips | Select then deselect | `category` null when deselected | not-run | |
| TC-29 | Two-tap goal delete | Tap Delete twice on card | Goal removed after confirm | not-run | |

---

## Contributions (implemented — verify)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-30 | Add contribution | Add money modal | Row in `contributions`; card refetches | not-run | |
| TC-31 | Progress calculation | Add contributions totaling 50% of target | UI shows 50% progress | not-run | |
| TC-32 | Contribution note | Add with optional note | Note persisted and displayed | not-run | |
| TC-33 | Celebration | Push goal to 100%+ | Celebration overlay/toast shown | not-run | |
| TC-34 | Delete contribution | Two-tap delete in expanded list | Contribution removed; totals update | not-run | |

---

## Edge cases (planned)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-40 | Empty state | No goals yet | Friendly empty-state message | not-run | |
| TC-41 | Over-target contribution | Contribute more than target | UI handles gracefully (e.g. 100%+ display) | not-run | |
| TC-42 | Missing env vars | Remove `.env` values, start app | Clear error or fallback message | not-run | |
| TC-43 | Mixed currencies summary | INR + USD goals | Dashboard shows separate progress per currency | not-run | |
| TC-44 | 360px layout | Resize to 360px width | No horizontal overflow; tap targets ≥ 44px | not-run | |
| TC-45 | PWA manifest | Check `manifest.webmanifest` + meta | Valid manifest linked from `index.html` | not-run | |

---

## Device ID (legacy — pre-auth)

_Still used for `claim_device_data` on sign-in; not primary data scope after auth._

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-10 | First visit generates ID | Clear localStorage, load app | `device_id` stored in localStorage | not-run | |
| TC-11 | Return visit reuses ID | Reload page | Same `device_id` as before | not-run | |

---

## Auth (v0.4)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-60 | Unauthenticated gate | Open `/` while signed out | `LoginPage` shown, not Dashboard | not-run | |
| TC-61 | Sign up | Create account with email/password | Session active or confirm-email message | not-run | |
| TC-62 | Sign in | Log in on second browser | Same goals as first browser | not-run | |
| TC-63 | Sign out | Tap Sign out in **Settings** | Returns to `LoginPage`; data hidden | not-run | |
| TC-64 | Claim device data | Sign in on browser with pre-auth goals | Toast shows linked count; goals visible | not-run | |
| TC-65 | RLS blocks anon | Call goals API without JWT after `add_auth.sql` | No data returned / error | not-run | |

---

## Auth — Google OAuth (v0.5)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-66 | Google button visible | Open `LoginPage` | "Continue with Google" shown above email form | not-run | |
| TC-67 | Google sign-in | Click Continue with Google (provider configured) | Redirect to Google → back to app → Dashboard | not-run | |
| TC-68 | Google cross-browser sync | Sign in with Google on two browsers | Same goals on both | not-run | |
| TC-69 | Google claim device data | Google sign-in on browser with pre-auth goals | Claim toast; goals visible | not-run | |
| TC-74 | Google provider missing | Click Google before Supabase setup | Error toast; stays on login | not-run | |

---

## Export / import

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-70 | Export backup | Settings → Download with data present | JSON file downloads | not-run | |
| TC-71 | Import merge | Import file with merge mode | Goals added alongside existing | not-run | |
| TC-72 | Import replace | Import file with replace mode | Old goals cleared; imported goals shown | not-run | |
| TC-73 | Invalid backup | Import malformed JSON | Error message in modal | not-run | |

---

## Phase 2 — Navigation (v0.6)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-90 | Bottom nav visible | Sign in; visit all tabs | **Updated session 84:** Month / Worth / ( + ) / Ledger — 3 destinations plus a raised Add button | not-run | |
| TC-91 | Bottom nav hidden on login | Open app signed out | No bottom nav on `LoginPage` | not-run | |
| TC-92 | Active tab highlight | Tap each tab | Current route highlighted in brand color | not-run | |
| TC-93 | ~~FAB above nav~~ | ~~Open Goals with goals / Activity~~ | **Superseded session 84** — the Ledger FAB was removed; Add now lives in the bar's centre. Replaced by TC-498 | superseded | 2026-09-20 |
| TC-94 | SPA routes | Refresh on `/transactions`, `/settings` | No 404; `vercel.json` rewrite works | not-run | |

---

## Phase 2 — Accounts (v0.6)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-100 | Create account | Settings → Add account | Row in `accounts`; balance = opening_balance | not-run | |
| TC-101 | Edit account | Tap account row → save name/type/color | Row updated | not-run | |
| TC-102 | Archive account | Archive account with transactions | Hidden from pickers; history kept | not-run | |

---

## Phase 2 — Transactions (v0.6)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-110 | Add expense | Activity → FAB → Expense | Balance decreases; appears in list | not-run | |
| TC-111 | Add income | Activity → Income | Balance increases | not-run | |
| TC-112 | Transfer | Transfer between INR accounts | Both balances update correctly | not-run | |
| TC-113 | Cross-currency transfer | Transfer INR → USD account | Error; transfer blocked | not-run | |
| TC-114 | Month filter | Change month on Activity | Only that month's transactions shown | not-run | |
| TC-115 | Delete transaction | Delete from list | Removed; balance recalculated | not-run | |

---

## Phase 2 — Monthly summary (v0.6)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-120 | KPI totals | Add income + expenses in month | Summary shows correct income, expenses, net, savings rate | not-run | |
| TC-121 | Category breakdown | Expenses in multiple categories | Chart/list matches transaction totals | not-run | |
| TC-122 | Account balances | View Summary | Matches `get_account_balances()` | not-run | |
| TC-123 | Mixed currency | INR + USD transactions | Separate summary sections per currency | not-run | |

---

## Phase 2 — Settings (v0.6)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-130 | Default currency pref | Change to USD in Settings | Saved to `user_profiles` | not-run | |
| TC-131 | Month start day | Set to 15th | Summary month boundaries respect setting | not-run | |
| TC-132 | Custom category | Add expense category | Appears in transaction form + summary | not-run | |
| TC-133 | Archive category | Archive system category | Hidden from picker; old txns keep label | not-run | |

---

## Phase 2 — Backup v2 (v0.6)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-140 | Export v2 | Settings → Download backup | JSON includes goals, accounts, categories, transactions | not-run | |
| TC-141 | Import v2 merge | Import v2 on device with data | Finance + goals merged | not-run | |
| TC-142 | Import v2 replace | Replace mode | All finance + goals replaced | not-run | |
| TC-143 | Import v1 legacy | Import old goals-only backup | Goals import; no finance error | not-run | |

---

## Goal detail modal

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-80 | Card opens modal | Click goal card body | `GoalDetailModal` with full details | not-run | |
| TC-81 | Actions don't open modal | Click Add money / edit / delete | Action runs; modal does not open | not-run | |

---

## Deployment (Vercel)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-50 | Production build | `npm run build` | `dist/` created without errors | pass | 2026-06-14 |
| TC-51 | Vercel deploy | `npx vercel --prod --yes --scope singhnitin-6610s-projects` | Deployment READY; `▲ Aliased` line present. **The `--scope` flag is required** — without it the CLI reports `"Not authorized"` even when correctly logged in | pass | 2026-10-11 |
| TC-51b | Phase 2 deploy | `npx vercel --prod` after finance | `dpl_8wdpUKN1mdGTHur37Kxc9iCq1F1A` READY | pass | 2026-06-14 |
| TC-52 | Production page load | Open `savings-tracker-azure.vercel.app` | App shell loads; title "Savings Tracker" | pass | 2026-10-11 |
| TC-53 | SPA client routing | Request `/worth`, `/transactions`, `/settings`, `/goals` directly after deploy | All 200 via the `vercel.json` rewrite (no server-side file exists for them) | pass | 2026-10-11 |
| TC-54 | Prod Supabase connect | Create goal on production URL | Goal persists in Supabase | not-run | |
| TC-55 | Env vars not in git | `git log --all -- .env` | No commits containing `.env` | pass | 2026-09-20 |
| TC-51c | Deploy from the cloud environment | `npx vercel --prod --yes --token "$VERCEL_TOKEN"` with `.vercel/project.json` written by hand | `▲ Aliased`; a team-scoped token makes `whoami` report "User not found", which is expected | pass | 2026-10-11 |
| TC-56 | GitHub auto-deploy | Push to connected `main` branch | Vercel preview/production build triggers | blocked | 2026-06-14 |

---

## v0.7 — Smooth rendering & cache

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-150 | Tab switch no skeleton | Sign in → load Goals → switch Activity ↔ Settings 10× | No skeleton flash; cached UI instant | not-run | |
| TC-151 | Scroll preserved | Scroll Goals down → Activity → back Goals | Scroll position restored | not-run | |
| TC-152 | Month preserved on Activity | Change month → switch tab → return | Same month selected | not-run | |
| TC-153 | Summary month link | Goals summary → "View all transactions" | Activity opens with matching `?month=` | not-run | |
| TC-154 | Background refresh | Add transaction | List + Goals balances update without blank UI | not-run | |

---

## v0.7 — Mobile FABs & install prompt

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-160 | Add goal FAB (mobile) | Goals tab, goals exist, tap + FAB | `GoalForm` opens | not-run | |
| TC-161 | Add transaction FAB (mobile) | Activity tab, tap + FAB | `TransactionForm` opens | not-run | |
| TC-162 | FAB with install banner | iOS Safari with install prompt visible | FAB still tappable (right side) | not-run | |

---

## v0.7 — Summary chart & categories

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-170 | Horizontal breakdown | Expenses in 3+ categories | Stacked bar + per-category bars match totals | not-run | |
| TC-171 | Duplicate category merge | Txns on duplicate category rows (same name) | Single bucket in breakdown | not-run | |
| TC-172 | Settings categories speed | Open Settings → Categories | List appears without long wait (cached) | not-run | |
| TC-173 | Balance after expense | Add expense on Activity | Goals summary balance decreases | not-run | |

---

## v0.7 — Icons & PWA

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-180 | Favicon | Browser tab | Rupee on purple rounded square | not-run | |
| TC-181 | Activity nav icon | Bottom nav Activity | Same rupee glyph as app icon | not-run | |
| TC-182 | PWA install icon | Add to home screen | `icon-192.png` / `icon-512.png` rupee art | not-run | |

---

## v0.7.1 — Modal scroll lock (mobile)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-190 | Add transaction — no background scroll | Mobile: open Add transaction → scroll form → tap Save | Page behind modal does not move; modal submits | not-run | |
| TC-191 | Add goal modal scroll | Mobile: Goals FAB → scroll long form → tap Create | Background locked; only modal body scrolls | not-run | |
| TC-192 | Nested modal lock | Goal detail → Add money → close inner → close outer | Scroll position restored; no double-unlock jump | not-run | |
| TC-193 | Account form on Activity | Mobile: Add account → scroll → Save | Same scroll-lock behavior as transaction form | not-run | |
| TC-194 | Import backup modal | Settings → Import → scroll JSON area | Background does not scroll on touch | not-run | |
| TC-195 | Escape closes modal | Desktop: open any modal → Escape | Modal closes; body scroll restored | not-run | |

---

## v0.8 — Settings & icons

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-200 | Currency icon row | Settings → Default currency | ₹ and $ icon toggles on same line as label | not-run | |
| TC-201 | Category chips | Settings → Categories | Categories show as colored chips with padding | not-run | |
| TC-202 | Lucide rupee nav | Activity tab + PWA icon | Stroke ₹ matches Settings dollar style | not-run | |

---

## v0.8 — Bottom nav & PWA

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-210 | Nav hides on add tx | Open Add transaction | Bottom nav slides away; returns on close | not-run | |
| TC-211 | PWA cold start | Launch installed PWA from home screen | Goals content visible immediately (not nav-only) | not-run | |
| TC-212 | Unknown path redirect | Navigate to `/` manually | Redirects to `/goals`; Goals tab active | not-run | |

---

## v0.8 — Summary & categories

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-220 | Total balance matches Settings | Two accounts ₹10k + ₹5k | Summary **Total balance** shows ₹15k (not minus expenses) | not-run | |
| TC-221 | Savings category excluded | Expense in savings-tagged category | Not in Expenses total or breakdown | not-run | |
| TC-222 | Income → goal | Add income tx; pick goal | Transaction + contribution created | not-run | |
| TC-223 | Cross-currency income→goal | INR income; USD goal selected | Contribution converted with rate note | not-run | |

---

## v0.8.2 — Net offset & savings rate

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-230 | One-time Net offset | Fresh user / clear `savings-lite-net-offset-15000-*`; INR balance ₹50k | Net shows ₹35k once; hint “₹15,000 excluded”; offset not reapplied on reload | superseded | 2026-06-14 |
| TC-231 | Offset waits for data | Sign in with empty accounts | Offset not applied during loading; no premature localStorage flag | not-run | |
| TC-232 | Savings includes goals | Add goal contribution in month | Savings total includes contribution; savings rate updates | not-run | |
| TC-233 | Expense → goal | Add expense tx; pick goal | Ledger expense + contribution; note says “From expense transaction” | not-run | |
| TC-234 | Expense/income goal switch | Select goal on expense; switch to income | Goal selection preserved | not-run | |
| TC-235 | Cross-currency expense→goal | INR expense; USD goal | Contribution converted with rate note | not-run | |

---

## v0.9 — Summary layout

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-240 | Goals column separate | Add category savings + goal contribution same month | **Savings** and **Goals** show different amounts | not-run | |
| TC-241 | Goals this month list | Contributions to 2 goals in month | List shows each goal name + amount | not-run | |
| TC-242 | No savings rate | Open Goals → monthly summary | No savings rate column | not-run | |
| TC-243 | Total balance label | Open summary | Shows **Total balance**, not “Net” | not-run | |
| TC-244 | PWA loads after deploy | Cold-start installed PWA | Goals content visible (not white screen) | not-run | |
| TC-245 | Web/PWA same total balance | Same account on browser + PWA | Total balance matches | not-run | |

---

## v0.10 — Category budgets

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-250 | Set budget | Settings → Budgets → set Food ₹10k → Save | Persists; reload shows ₹10,000 | not-run | |
| TC-251 | Budget target line | Spend ₹6k in Food (budget ₹10k) | Bar under dashed target line; legend `₹6k / ₹10k` | not-run | |
| TC-252 | Over budget | Spend ₹12k in Food (budget ₹10k) | Bar rose; "over by ₹2,000" tag | not-run | |
| TC-253 | Header totals | Multiple budgets set | Chart header shows total spent / total budget | not-run | |
| TC-254 | Savings cats excluded | Savings category in Budgets list | Not shown (only spending categories) | not-run | |
| TC-255 | Budget backup round-trip | Export then import backup | `monthly_budget` preserved | not-run | |

---

## v0.10.1 — Default-currency summary

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-260 | Single-currency summary | Default INR; USD goal exists | Goals tab summary shows INR only (no USD header block) | not-run | |
| TC-261 | Balances list scoped | INR default; USD account in Settings | Summary balance list shows INR accounts only | not-run | |
| TC-262 | USD goal still on grid | USD goal with INR default | Goal card still visible on Goals tab | not-run | |

## v0.10.2 — Goal save / load fix

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-270 | Edit IND Money goal | Edit target/name → Save | Goal updates; no "Failed to load goals" | not-run | |
| TC-271 | Add money to goal | Add contribution to any goal | Progress updates; no load error | not-run | |
| TC-272 | Orphan contribution visible | Goal with pre-auth contribution | Saved amount includes contribution after reload | not-run | |

---

## v0.11.1 — Chart overflow + in-app tab flash

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-310 | Desktop category chart contained | Goals @ 1280px with 8+ expense categories | Chart stays inside card; no horizontal page scroll | not-run | |
| TC-311 | In-app tab switch no flash | Goals → Activity → Goals (no edits) | No skeleton pulse; scroll position preserved on Goals | not-run | |
| TC-312 | Tx mutation background refresh | Add transaction on Activity | Goals summary updates without blanking | not-run | |

---

## v0.11.2 — Browser tab / Chrome focus flash

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-320 | Chrome tab switch | Switch to another tab, return to app | No skeleton; data unchanged | not-run | |
| TC-321 | Chrome minimize restore | Minimize window, restore | Same as TC-320 | not-run | |
| TC-322 | Sign out clears cache | Settings → Sign out | Login screen; no stale data on next sign-in | not-run | |

### Finance feature pack (session 43)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-323 | Net worth card | Activity → Overview | Current balance + 12-month line chart | not-run | |
| TC-324 | Net worth MoM | Activity Overview with 2+ months data | MoM delta shown vs prior month | not-run | |
| TC-325 | Insight cards | Activity Overview | Spending/income/savings vs last month chips | not-run | |
| TC-326 | Over-budget insight | Spend over category budget | Warning chip with over-by amount | not-run | |
| TC-327 | Activity search | Type in search box | Filters by note/category/account | not-run | |
| TC-328 | Activity account filter | Select account in filter | Only that account's tx shown | not-run | |
| TC-329 | Activity amount range | Set min/max | Tx outside range hidden | not-run | |
| TC-330 | Clear filters | Apply filters → Clear | All tx for month restored | not-run | |
| TC-331 | Goal forecast line | Goal with recent contributions | "At your pace, done by …" on GoalCard | not-run | |
| TC-332 | History cache refresh | Add tx → return to Activity Overview | Net worth/insights update after stale refresh | obsolete | Overview removed session 46 |

### Goals summary bars (session 44)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-333 | Goals progress bars | Goals tab → summary sidebar | All goals in one card with horizontal bars | obsolete | Moved to Home tab session 56 — see TC-360 |
| TC-334 | Bars sort order | Multiple goals at different % | Lowest % goal appears first | not-run | |
| TC-335 | No pie chart | Goals main column | No "Overall progress" donut | not-run | |
| TC-336 | No monthly goals list | Summary sidebar | No "Goals this month" dollar list | not-run | Monthly goal $ still in stat grid |

### Transaction add fix (session 45)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-337 | Add expense | Activity → Add transaction → save | Toast success; tx appears in list | not-run | |
| TC-338 | Category auto-select | Open form before categories warm | First category selected or submit succeeds | not-run | |
| TC-339 | Tx different month | Add tx dated in prior month | Month picker switches; tx visible | not-run | Custom month_start_day |
| TC-340 | Filter cleared on add | Type filter = Expense; add Income | Filter resets to All; income visible | not-run | |
| TC-341 | Transfer create | Add transfer between accounts | Saves without full-history fetch delay | not-run | |

### Remove Activity overview (session 46)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-342 | No overview block | Open Activity tab | Month picker + filters + list only; no net worth/insights | not-run | |
| TC-343 | No full history fetch | Activity tab open | Month-scoped load only; no `loadHistory` | not-run | |

### Categories, recurring, banks (session 47)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-344 | Sub-category create | Settings → Categories → add child under parent | Tree shows parent + child; picker groups by parent | not-run | Requires migration |
| TC-345 | Delete all categories | Categories → delete all | Empty list; optional starter pack | not-run | |
| TC-346 | Recurring auto-post | Create monthly rule with past `next_run_date` → reopen app | Transaction created; toast on Activity; rule advances | not-run | |
| TC-347 | Recurring pause/skip | Pause rule; set skip next | No post while paused; skip defers one cycle | not-run | |
| TC-348 | Bank icon on account | Settings → account → pick ICICI/SBI | Icon on card and form | not-run | |
| TC-349 | Migration SQL | Run `add_subcategories_recurring_bank.sql` in Supabase | No `42P13`; RPC returns `bank` column | not-run | DROP FUNCTION included |

### Goals list + modal (session 48)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-350 | Days left on bar | Goals tab → progress list | Each goal shows days left + % | not-run | |
| TC-351 | Open goal modal | Click a goal row | `GoalDetailModal` with contributions, forecast | not-run | |
| TC-352 | No duplicate goals | Goals tab layout | Bars in main column only; not in summary sidebar | not-run | |

### Daily recurring (session 49)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-353 | Daily rule create | Recurring → Daily → save | Rule saved; `next_run_date` advances by 1 day | not-run | Requires migration; session 62 adds idempotent SQL + app error hint |

### Daily recurring hardening (session 62)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-360 | Daily without migration | Save daily rule on DB with old frequency CHECK | Toast explains run `add_recurring_daily_frequency.sql` | not-run | `assertRecurringNoError` |
| TC-361 | Daily after migration | Run SQL then create daily rule | Rule saved; `day_of_month` null; next run computed | not-run | |
| TC-362 | Edit schedule to daily | Edit monthly rule → Daily → save | `day_of_month` cleared; `next_run_date` recalculated | not-run | `normalizeRecurringSchedule` on update |
| TC-363 | Interval unit label | Select Daily frequency in form | “Every (days)” shown | not-run | |
| TC-364 | Local production build | `npm run build` after clean install | Vite build succeeds | pass | session 62 |

### Separate tabs + goals + snapshots (session 63)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-365 | 4-tab nav | Open app on mobile/desktop | Goals, Activity, Summary, Settings visible | not-run | |
| TC-366 | Activity standalone | Tap Activity tab | `/transactions`; month picker; tx list | not-run | |
| TC-367 | USD goal visible | Goals tab with INR + USD goals, default INR | Both goals listed | not-run | F-113 |
| TC-368 | Category delete preserves tx | Delete category with past transactions | Activity still shows original category name | not-run | Requires snapshot migration |
| TC-369 | Category rename preserves tx | Rename category; view old transactions | Old txs keep name at time of snapshot | not-run | |
| TC-370 | Summary tx link | Summary → View transactions | Opens `/transactions?month=…` | not-run | |

### Activity table + pagination (session 64)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-371 | Pagination bottom only | Activity with 10+ transactions | Pagination below list only; none above | not-run | F-101 |
| TC-372 | Column alignment | Activity desktop @ lg+ | Headers align with Description, Account, Amount, Actions | not-run | F-115 |
| TC-373 | Icon edit/delete | View expense/income row | Pencil + Trash icons; aria-labels present | not-run | F-116; supersedes TC-355 text buttons |
| TC-374 | Transfer row actions | View transfer row | Delete icon only; no edit | not-run | |

### Goals cards + nav + Settings (session 65)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-386 | Goal card grid | Goals tab with 2+ goals | Cards in responsive grid; up to 6 cols on xl | not-run | F-117 |
| TC-387 | Days left on card | View goal card | Days left top-right; no calendar date row | not-run | F-118 |
| TC-388 | No track badge on card | View goal card | No on-track / behind chip on card | not-run | F-118 |
| TC-389 | New goal below grid | Scroll Goals tab | Dashed “New goal” CTA below cards; no FAB | not-run | F-119 |
| TC-390 | Summary first nav | Open app | Summary tab first; `/` lands on Summary | not-run | F-120 |
| TC-391 | Activity rupee icon | View bottom/sidebar nav | Activity shows ₹ icon | not-run | F-123 |
| TC-392 | Activity full-width table | Activity @ desktop | Table spans full content width | not-run | F-121 |
| TC-393 | Activity chip filters only | Activity filter bar | Month + type chips only; no search/amount | not-run | F-122 |
| TC-394 | Tx category chips wrap | Add transaction → Category | Chips side-by-side wrapping | not-run | F-124 |
| TC-395 | No Settings budgets | Settings page | No Budgets section | not-run | F-126 |
| TC-396 | Settings vertical | Settings @ desktop | Sections stacked vertically | not-run | F-125 |

### Summary Overall / Monthly tabs (session 66)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-397 | Default Overall tab | Open Summary | Overall tab selected; no month picker | not-run | F-127 |
| TC-398 | Switch to Monthly | Tap Monthly tab | Month picker appears; stats scoped to month | not-run | F-127 |
| TC-399 | Overall all-time stats | Overall with historical tx | Income/expenses reflect all transactions | not-run | F-128 |
| TC-400 | Overall goal total | Overall with goal contributions | Goals column shows lifetime contributions | not-run | F-128 |
| TC-401 | Overall chart no budget | Overall view with budgets set | Chart has no budget target lines | not-run | F-128 |
| TC-402 | Monthly chart budget | Monthly view with budgets | Budget lines/over-budget still shown | not-run | F-76 + F-127 |
| TC-403 | Footer link Overall | Overall tab | “View all transactions” → `/transactions` | not-run | |
| TC-404 | Footer link Monthly | Monthly tab | “View transactions this month” with `?month=` | not-run | |

### Category spending heatmap (session 67)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-405 | Heatmap renders | Summary with expense data | Colored tiles per category; no pie chart | not-run | F-129 |
| TC-406 | Tile size by spend | Categories with unequal amounts | Larger share → wider tile | not-run | F-129 |
| TC-407 | Over-budget tile | Category over monthly budget | Tile rose-colored; list badge | not-run | F-129 |
| TC-408 | Heatmap tooltip | Hover/focus a tile | Amount, %, budget details | not-run | F-129 |
| TC-409 | Chart settings | Gear → sort + list toggle | No pie/donut or size slider | not-run | F-108 update |
| TC-410 | Overall heatmap | Overall tab with history | Heatmap shows all-time category totals | not-run | F-127 + F-129 |

### Heatmap category transactions modal (session 68)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-411 | Open modal | Click a heatmap tile on Summary | Modal opens with category name + tx count | not-run | F-130 |
| TC-412 | Tx list content | Modal with transactions | Date, note/account, expense amount per row | not-run | F-130 |
| TC-413 | Pagination | Category with >10 txs | 10 per page; Previous/Next; range label | not-run | F-130 |
| TC-414 | Overall scope | Overall tab → click tile | Modal txs match all-time category total | not-run | F-128 + F-130 |
| TC-415 | Monthly scope | Monthly tab → click tile | Modal txs limited to selected month | not-run | F-127 + F-130 |
| TC-416 | Close modal | X or backdrop | Modal closes; heatmap still visible | not-run | F-130 |
| TC-417 | No list below chart | Summary with expense data | Heatmap only; no category table under tiles | not-run | session 68 |

### Activity snapshot fallback (session 70)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-418 | Add tx without migration | DB without snapshot columns | Expense/income saves successfully | not-run | F-131 |
| TC-419 | Edit tx without migration | Edit existing transaction | Update saves without column error | not-run | F-131 |
| TC-420 | Empty month loads | Activity → month with no txs | Shows empty state, not infinite skeleton | not-run | F-131 |
| TC-421 | Invalid tx date | Transaction with bad `transaction_date` | List renders; date shows fallback label | not-run | session 70 |
| TC-422 | Form not pre-mounted | Visit Activity tab | No transaction modal until Add clicked | not-run | session 70 |

### Savings/goal Activity highlight (session 72)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-423 | Savings row highlight | Expense in savings category | Light green row on Activity | not-run | F-132 |
| TC-424 | Goal row highlight | Expense/income tagged to goal | Light green row on Activity | not-run | F-132 |
| TC-425 | No savings double count | Savings category + goal chip on new expense | Summary Savings unchanged; Goals increases | not-run | F-133 |
| TC-426 | Savings without goal | Expense in savings category, no goal | Counts in Summary Savings; green row | not-run | F-132 + F-76 |
| TC-427 | Goal link migration | After `add_transaction_goal_link.sql` | `goal_id` on tx; contribution has `source_transaction_id` | not-run | session 72 |

### Goal sync on transaction delete (session 74)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-428 | Delete goal-linked tx | Activity → delete expense with goal chip | Tx removed; goal saved amount decreases | not-run | F-134 |
| TC-429 | Delete savings+goal tx | Delete savings category tx tagged to goal | Contribution removed; Summary/Goals update | not-run | F-134 |
| TC-430 | Legacy linked delete | Delete tx linked only by contribution note | Matching contribution removed | not-run | F-134 |

### Performance pass (session 75)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-431 | Chunk split | `npx vite build` | Separate `react-vendor`, `supabase`, `react-router`, `date-fns`, `lucide` chunks | pass | F-135 |
| TC-432 | Lazy route load | Navigate to Settings | Settings chunk fetched on demand, not in initial bundle | not-run | F-135 |
| TC-433 | Idle prefetch | Idle on Summary, then open Activity | Activity chunk already cached; no visible delay | not-run | F-135 |
| TC-434 | Asset caching | Reload after deploy | Hashed assets served from immutable cache | not-run | F-135 |

### First-paint regressions (session 76)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-435 | Summary cold start | Hard reload on `/summary` | Skeleton then content; never a blank panel or `Suspense` flash | not-run | F-136 |
| TC-436 | Summary chart first paint | Cold start with expense data | Heatmap renders without a separate lazy fallback | not-run | F-136 |
| TC-437 | Activity first load | Open Activity on a fresh session | Transactions load on "All" with no chip toggle needed | not-run | F-136 |
| TC-438 | Day group rendering | Scroll a long ledger | All day groups paint; no blank blocks from `content-visibility` | not-run | F-136 |
| TC-439 | No duplicate fetch | Open Activity, watch network | One request per cache key despite mount-time fetching | not-run | F-136 |
| TC-440 | Empty month still loads | Activity → month with no txs | Empty state, not an infinite skeleton | not-run | F-136 + F-131 |

### Add transaction modal layout (session 77)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-441 | Save in header | Open Add transaction | Save sits top-right next to Close; reachable without scrolling | not-run | F-137 |
| TC-442 | Horizontal category chips | Open Add transaction → Category | Chips scroll sideways per group; no tall vertical stack | not-run | F-137 |
| TC-443 | Save disabled states | Edit a transfer | Save disabled with the transfer notice shown | not-run | F-137 |

### Goal linking without the category migration (session 78)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-444 | Add money without migration | Goals → Add money on a DB missing `categories.goal_id` | Contribution + Activity tx recorded; no "run the migration" error | not-run | F-138 |
| TC-445 | Null category tx | Inspect the tx from TC-444 | `category_id` null, `goal_id` set, contribution has `source_transaction_id` | not-run | F-138 |
| TC-446 | Goal picker visible | Add transaction → expense | "Add to goal (optional)" row with `None` + one chip per goal | not-run | F-139 |
| TC-447 | Explicit goal contribution | Pick a goal, save an expense | Toast "applied to goal"; goal saved amount increases | not-run | F-139 |
| TC-448 | Cross-currency goal | USD account, INR goal | Hint shows conversion; contribution stored in goal currency | not-run | F-139 |
| TC-449 | None resets link | Pick a goal, then tap `None` | No contribution created on save | not-run | F-139 |
| TC-450 | Explicit beats category | Goal-linked category + different goal chip | Explicit pick wins; hint names the chosen goal | not-run | F-139 |
| TC-451 | Picker hidden on transfer | Switch type to Transfer | Goal picker and category section hidden | not-run | F-139 |
| TC-452 | Edit shows read-only note | Edit a goal-linked tx | "Counts toward goal … Delete and re-add to change this" | not-run | F-139 |
| TC-453 | Goals group after migration | Run `add_goal_category_link.sql`, reopen modal | **Goals** group appears in the category picker | not-run | F-138 |

### Add-to-goal → Activity (session 79)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-454 | Add money → Activity | Goals → Add money → open Activity current month | Expense appears with goal name (or category name) | not-run | F-140 |
| TC-455 | Custom month start | Profile `month_start_day` ≠ 1; add money; open Activity | Tx visible in the active custom period without chip toggle | not-run | F-140 |
| TC-456 | Uncategorized title | Force null category on goal add | Row title is Expense, not Transfer | not-run | F-140 |
| TC-457 | Overall summary | Add money → Summary Overall | Expense reflected after refresh/stale refetch | not-run | F-140 |

### Two-step add transaction (session 80)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-458 | Keypad step | Activity → Add | Amount step with type toggle + keypad; no native number field | not-run | F-141 |
| TC-459 | Continue gate | Amount empty / 0 | Continue disabled | not-run | F-141 |
| TC-460 | Back to amount | Details → tap amount summary | Returns to keypad step with amount preserved | not-run | F-141 |
| TC-461 | Wrap chips | Details with many categories/goals | Chips wrap; no horizontal scroll | not-run | F-141 |
| TC-462 | No default goal | Open details | No goal chip selected | not-run | F-141 |
| TC-463 | Toggle goal off | Select goal, tap again | Goal cleared; no contribution on save | not-run | F-141 |
| TC-464 | Require category | Save without category | Error "Select a category" | not-run | F-141 |
| TC-465 | Goal-linked cats | Goal has linked savings category | Category under Goals only, not in Category section | not-run | F-141 |
| TC-466 | Recurring monthly | Check Make recurring, leave Monthly, save | Tx + recurring rule; toast mentions recurring | not-run | F-142 |
| TC-467 | Recurring weekly | Check + Weekly, save | Rule frequency weekly | not-run | F-142 |
| TC-468 | Transfer no recurring | Type Transfer on details | Make recurring hidden | not-run | F-142 |
| TC-469 | Edit no wizard | Edit existing tx | Single form; no keypad step | not-run | F-141 |

### Activity pagination (session 50)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-354 | Page size 50 | Activity → select 50 | Up to 50 tx per page | not-run | |
| TC-355 | Edit delete same line | View any expense row | Amount + icon Edit/Delete on one line | not-run | **Session 64:** Pencil/Trash2 icons |
| TC-356 | Page reset on filter | Change month or filter | Page returns to 1 | not-run | |

### Horizontal categories (session 51)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-357 | Chip groups | Settings → Categories | Parent + subs in horizontal wrap rows | not-run | |

### Full-width chart (session 53–54)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-358 | Chart full width | Summary tab desktop | Chart spans page width; bars not capped narrow | not-run | |
| TC-359 | Amount labels clear | Tall bars on Summary | Amount text above bars, no overlap | not-run | Session 54 fix |

### Home + Summary tabs (session 56)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-360 | Home tab | Open Home | Goals list + Activity transactions on one page | obsolete | **Session 63:** separate Goals + Activity tabs; `/goals` goals only |
| TC-361 | Summary tab | Open Summary | Stats + chart + balances; no goals list | not-run | Route `/summary` |
| TC-362 | Tx redirect | Visit `/transactions?month=2026-06` | Lands on Home with same month | obsolete | **Session 63:** `/transactions` is Activity tab; no redirect |
| TC-363 | Nav three tabs | Bottom/sidebar nav | Home · Summary · Settings only | obsolete | **Session 63:** 4 tabs — Goals · Activity · Summary · Settings |

### Category pie chart (session 57)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-364 | Pie renders | Summary tab with expense data | Centered pie; one slice per category | not-run | |
| TC-365 | Slice proportions | Multiple categories with known amounts | Slice angles match % of total spending | not-run | |
| TC-366 | Over-budget slice | Category over monthly budget | Slice rose; legend "over by X" badge | not-run | |
| TC-367 | Hover tooltip | Hover slice (desktop) | Rich tooltip: name, amount, %, budget | not-run | Updated session 60 — was native `<title>` only |
| TC-368 | Empty month | Summary with no expenses | "No spending breakdown this month" | not-run | |
| TC-369 | Large sizing | Summary @ desktop | Pie scales up with `large` prop | not-run | |

### Obsolete (bar chart era — session 57)

| ID | Area | Notes |
|----|------|-------|
| TC-358 | Full-width bars | Superseded — pie chart session 57 |
| TC-359 | Bar label overlap | N/A — no bar labels |

### Chart settings (session 58)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-370 | Settings gear | Summary → tap gear icon | Popover opens with style/sort/legend options | not-run | |
| TC-371 | Donut style | Settings → Donut | Ring chart with total in center | not-run | |
| TC-372 | Hide legend | Uncheck "Show category list" | List hidden; chart remains | not-run | |
| TC-373 | Prefs persist | Change settings → reload page | Same chart options restored | not-run | localStorage |
| TC-374 | Reset settings | Settings → Reset | Defaults: pie, amount sort, legend on, size 380 | not-run | |

### Slice hover tooltip (session 60)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-375 | Rich tooltip | Hover a slice | Tooltip shows name, amount, %, budget | not-run | |
| TC-376 | Slice dimming | Hover one slice | Other slices fade | not-run | |
| TC-377 | Keyboard tooltip | Tab to slice, focus | Same tooltip as hover | not-run | |
| TC-378 | Clear on leave | Move mouse off chart | Tooltip disappears | not-run | |

### Resizable chart + summary trim (session 61)

| ID | Area | Steps | Expected | Result | Notes |
|----|------|-------|----------|--------|-------|
| TC-379 | Default chart size | Open Summary with expenses | Chart ~380px, centered | not-run | |
| TC-380 | Drag resize | Drag bottom-right handle | Chart grows/shrinks; size persists on reload | not-run | |
| TC-381 | Size slider | Settings → adjust Chart size | Chart updates live | not-run | |
| TC-382 | Center aligned | Summary @ desktop | Chart centered, not left-aligned | not-run | |
| TC-383 | No income list | Summary with income tx | No "Income by category" card; Income stat still shown | not-run | |

---

## Regression log

_Add a row here after each release or bug fix._

| Date | Area | What was verified |
|------|------|-------------------|
| 2026-06-14 | Scaffold | `npm run dev` succeeds |
| 2026-06-14 | Data layer + lint | `npm run lint` passes after goals/contributions hooks |
| 2026-06-14 | Production build | `npm run build` succeeds locally |
| 2026-06-14 | Vercel deploy | Production alias live at `savings-tracker-azure.vercel.app` |
| 2026-06-14 | Auth + backup build | `npm run lint` and `npm run build` pass after Supabase Auth |
| 2026-06-14 | Google OAuth | `npm run lint` passes after Google sign-in UI |
| 2026-06-14 | Phase 2 finance | `npm run lint` and `npm run build` pass; deployed `dpl_8wdpUKN1mdGTHur37Kxc9iCq1F1A` |
| 2026-06-14 | v0.7 smooth rendering | `npm run build` pass; `AppDataProvider` + `PersistentTabs` |
| 2026-06-14 | v0.7 categories + chart | `npm run build` pass; horizontal bars + dedupe grouping |
| 2026-06-14 | v0.7 bundle deploy | `dpl_9G76wuEeYGzRS8YUTSJeZ4vpkBEt` — sessions 13–16 live |
| 2026-06-14 | v0.7.1 modal scroll lock | `npm run build` pass; `ModalShell` + `useBodyScrollLock`; deployed `dpl_GmRJxcUV5vnoNf7NtXjM1Gegzz3c` |
| 2026-06-14 | v0.8 settings + nav hide | Deployed `dpl_9cMTc1xvgNFSTP9JHS65KiK2JH1w` |
| 2026-06-14 | v0.8 Lucide PWA icon + padding | Deployed `dpl_7dAcpAxeSrYu56Qm8vL23NXrxjzP` |
| 2026-06-14 | v0.8 local features | `npm run build` pass; Net formula, PWA routing, tx→goal, savings category (not deployed) |
| 2026-06-14 | v0.8.1 Net = balances | Deployed `dpl_48F1c9qrJvjbAKDimti8vA2WqvbG`; one-time ₹15k offset |
| 2026-06-14 | v0.8.2 expense→goal | `npm run build` pass; goal chips on expense tx (local; not deployed) |
| 2026-06-14 | v0.9 summary polish | Deployed `dpl_J8AYJzLDifXG1a5i8CVhrMQ72BZT` — total balance, goals split, no savings rate |
| 2026-06-14 | v0.9 PWA white screen fix | Deployed `dpl_4561DtfyVqRpxwRxn3SoeWgerzon`; `useState` import restored |
| 2026-06-16 | v0.9.1 category bar charts | Deployed `dpl_4bydxU1xLQW6ph2pFbBTN2qWj3Fm` |
| 2026-06-16 | v0.10 category budgets | `npm run build` pass; migration applied; deployed `dpl_6Ha3rUxhexj1KefwAZLsNLMpuvt3` |
| 2026-06-16 | v0.10 production redeploy | `npm run build` pass; deployed `dpl_5omZmdhEkxa43YcojQAsjGs3oX2R` (no code delta) |
| 2026-06-16 | v0.10.2 production redeploy | `npm run build` pass; deployed `dpl_H3ZAQPpHAcUPAv8RN2VbZfBnKWp5` (no code delta) |
| 2026-06-16 | v0.10.1 default-currency summary | `npm run build` pass; preferredCurrency filter (local; not deployed) |
| 2026-06-16 | v0.10.1 production deploy | Deployed `dpl_3vXo8iDvn63rboSRJ5ZLwWY5DMrT` — default-currency summary live |
| 2026-06-16 | v0.10.2 goal save fix | Migration applied; deployed `dpl_8bxRorY2gXGbBSMfTmLWeFX9rtwe` |
| 2026-06-16 | v0.10.3 tx edit + goal contrib | Deployed `dpl_4CxBcnXQ1yK6bfznUpV6DrBCFxu2` |
| 2026-06-16 | v0.11 desktop-first UI | Deployed `dpl_3bXvRfoZsDjq6FZJRfyFf1eSjYBz` |
| 2026-06-16 | v0.11.1 chart + tab flash | Deployed `dpl_G63rco3hVp95zEB9Bscz5MpCiPhh` |
| 2026-06-16 | v0.11.2 browser focus flash | Deployed `dpl_D6Jdkdj5bMfYmXLvyPhSSDEVKmeq` |
| 2026-06-23 | v0.12 finance feature pack | `npm run build` pass; deployed `dpl_12u4qX5Q7gNcmSTN6PsHGFo3VdSd` |
| 2026-06-23 | v0.12.1 goals summary bars | `npm run build` pass; deployed `dpl_CV9D4vX2mQn83gWEN7ajfB4egr1X` |
| 2026-06-23 | v0.12.2 transaction add fix | `npm run build` pass; deployed `dpl_BrDv9LqEZP25gdcTSULBYMu1b3AA`, `dpl_asdLrUn7GsVKVUNEX7YmQhbHtwk9` |
| 2026-06-23 | v0.12.3 remove Activity overview | `npm run build` pass; deployed `dpl_UESw1RoWFExdYPKfvyNsSaQzQS1a` |
| 2026-06-23 | v0.13 categories recurring banks | `npm run build` pass; deployed `dpl_FeHGJsUPndg94gMdPag3xoXZW8wD`; migration `add_subcategories_recurring_bank.sql` updated with DROP FUNCTION |
| 2026-06-23 | v0.14 UX polish bundle | `npm run build` pass; deployed `dpl_35QfDCM9dFrooiG4DYNYDF6kvT81` — goals modal, daily recurring, Activity pagination, horizontal categories |
| 2026-06-23 | v0.14.5 full-width chart deploy | `npm run build` pass; deployed `dpl_9aMD9x3TVwRBRNeFkkPWhgvfiYz2` |
| 2026-06-23 | v0.15 Home + Summary tabs | `npm run build` pass; tab merge + SummaryPage (deploy pending) |
| 2026-06-23 | v0.16 category pie chart | `npm run build` pass; SVG pie in CategoryBreakdownChart (deploy pending) |
| 2026-06-23 | v0.17 production deploy | `npm run build` pass; deployed `dpl_JAuw2D4fW8sw1RnA1KUFG6mtmx62` — pie + chart settings |
| 2026-06-23 | v0.17.1 slice hover tooltip | `npm run build` pass; rich tooltip on slice hover (deploy pending) |
| 2026-06-23 | v0.18 resizable chart | `npm run build` pass; drag resize + remove income list (deploy pending) |
| 2026-07-04 | v0.19 Phase 2 commit + daily recurring fix | `npm run build` pass locally; git commit `f912255` on `master`; daily recurring migration + app hardening (deploy pending) |
| 2026-07-04 | v0.20 separate tabs + snapshots | `npm run build` pass locally; 4-tab nav; all-currency goals; category snapshot on transactions (deploy pending) |
| 2026-07-04 | v0.21 Activity table polish | `npm run build` pass locally; bottom-only pagination; aligned columns; icon edit/delete (deploy pending) |
| 2026-07-04 | v0.22 Goals cards + Activity + Settings | `npm run build` pass locally; GoalCard grid; Summary first nav; Activity full-width + chip filters; Settings budgets removed (deploy pending) |
| 2026-07-04 | v0.23 Summary Overall/Monthly tabs | `npm run build` pass locally; Overall default; all-time tx cache; lifetime goal totals (deploy pending) |
| 2026-07-04 | v0.24 category spending heatmap | `npm run build` pass locally; heatmap replaces pie; simplified chart prefs (deploy pending) |
| 2026-07-04 | v0.25 heatmap modal + production | `npm run build` pass locally; deployed `dpl_7xNLvAb4tVxRCePmp1A88cM7S9hV`; git `550a09e`; GitHub push pending auth |
| 2026-07-05 | v0.26 Activity snapshot fallback | `npm run build` pass locally; Activity fix committed `b1a24b3` (deploy pending) |
| 2026-07-06 | v0.26 production deploy | `npm run build` pass locally + Vercel iad1; deployed `dpl_9Vx2e5VejXN4teqtWqYvvogPKu56`; GitHub push pending auth |
| 2026-07-06 | v0.27 savings/goal highlight | `npm run build` pass locally; green Activity rows + no savings double count (deploy pending) |
| 2026-07-06 | v0.27 production deploy | `npm run build` pass + Vercel iad1; deployed `dpl_9aLjkrW34G3jPFw9j4drawmRLGcx`; git uncommitted |
| 2026-07-06 | v0.28 goal delete sync | `npm run build` pass locally; delete tx removes linked contribution (deploy pending) |
| 2026-07-28 | v0.29 performance pass | `npm run build` pass; chunk splitting verified; deployed `dpl_Cw75nJLjSKD9qxSM1BsCshFfup7c` |
| 2026-07-28 | v0.29 Summary first paint | Summary renders skeleton then content on cold start; deployed `dpl_5XqosPbkdVQa5cYhNucX4sWVEYoL` |
| 2026-07-28 | v0.29 Activity first load | "All" loads without a chip toggle; deployed `dpl_64jGvUsKvR2sgvAmFHp3WQb2vFK8`, `dpl_ADKB9G2PiKnoRB9gSQg1xdzDJNcQ` |
| 2026-07-28 | v0.29 modal layout | Save in header; horizontal category chips; deployed `dpl_4XwD9zKTXek2f6xQuqdBwob3LAQ6` (current production) |
| 2026-08-01 | v0.29 goal linking fallback | `npx vite build` pass (~500ms); no lint errors; live schema audited via PostgREST — `add_goal_category_link.sql` confirmed missing; deployed `dpl_CP8Ma31JRgHr3G1zFGmqJEuBgvLo`; alias verified HTTP 200 |
| 2026-08-02 | v0.30 add-to-goal → Activity | `npx vite build` pass; deployed `dpl_FjzAXxKSDgG3cfKUMf9G5pQ6ZZJb` |
| 2026-08-02 | v0.30 two-step add transaction | `npx vite build` pass; keypad + wrapping chips + recurring checkbox; deployed `dpl_8dmxQz1Gv8bRBauLzGDKxEFhqVRU` (current production) |

---

## v0.31 — Paper-and-ink redesign (mobile, session 81)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-180 | Bundle boots after redesign | Load `127.0.0.1:5173`, read console | Sign-in page renders; no console errors | pass | 2026-09-05 |
| TC-181 | Changed modules parse | `curl` each changed file from the dev server | No `PARSE_ERROR` / `Transform failed` | pass | 2026-09-05 |
| TC-182 | Declaration order in `SummarySection` | Check `transactions` declared above `spendByDay` | Provider hook precedes its consumer | pass | 2026-09-05 |
| TC-183 | Month tab first paint | Sign in, open Month | Balance, sparkline, Spent/In/To goals render on first paint — no blank, no toggle needed | not-run | |
| TC-184 | Sparkline accuracy | Compare bar heights with the month's daily expenses | Bars scale to the month peak; today highlighted; tooltip shows date + amount | not-run | |
| TC-185 | Goals split | Open Goals with funded and unfunded goals | Funded under "In progress"; unfunded collapse to the colour-bar list; `＋ New goal` is the last row | not-run | |
| TC-186 | Not started heading hidden when empty | Fund every goal | "Not started" label absent; `＋ New goal` still reachable | not-run | |
| TC-187 | Segmented tabs navigate | Tap Month / Goals / Ledger / More | Correct route each time; active pill on the tapped tab | not-run | |
| TC-188 | ~~Bottom nav gone, no dead space~~ | ~~Scroll any tab to the bottom on mobile~~ | **Superseded session 84** — the bar is back by request, so the 4.5rem reservation is correct again. Replaced by TC-497 | superseded | 2026-09-20 |
| TC-189 | Settings plain list | Open Settings | Hairline-ruled rows, no cards-in-cards; email beside the title | not-run | |
| TC-190 | Webfonts load | Open any screen | Outfit headings, DM Sans text, DM Mono numerals; no fallback flash | not-run | |
| TC-191 | iOS Safari with install banner | Open on iOS Safari with the install prompt visible | Top tabs tappable; prompt does not overlay them | not-run | |
| TC-192 | Production alias serves the fix | Open `savings-tracker-azure.vercel.app` after the fix deploy | Month tab renders; no TDZ error in console | not-run | |

**Note:** TC-183 onward are `not-run` because agent testing stops at sign-in —
credentials are the user's to enter. These need a human pass on a real device.

---

## v0.32 — Savings on Summary (session 82)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-193 | Savings invariant (synthetic) | Import `monthlySummary.js` via the dev server; run fixtures in Monthly and Overall | `categorySavings + goalSavings === savings` in both modes | pass | 2026-09-06 |
| TC-194 | Goal-linked savings not double counted (synthetic) | Same fixtures; one savings-category expense also linked to a goal | Appears only in `byGoalSavings`; absent from `bySavingsCategory`; `expenses` excludes it | pass | 2026-09-06 |
| TC-195 | Savings cell with real data | Sign in, open Summary, both Monthly and Overall | Third cell reads Savings; equals category subtotal + goal subtotal in the list below | not-run | |
| TC-196 | Breakdown sections with real data | Summary with savings categories and goal contributions | Two sections with own subtotals; category rows sum to By category, goal rows to To goals | not-run | |
| TC-197 | No savings activity | Period with no savings and no goal contributions | Breakdown block hidden entirely; Savings cell reads zero | not-run | |
| TC-198 | Savings-only period | Period containing only savings activity | Not treated as empty; summary renders (the `isEmpty` guard ORs both savings terms) | not-run | |

**Note:** TC-195 onward are `not-run` — agent testing stops at sign-in.
TC-193/TC-194 are marked `pass` because they were verified against the real
`monthlySummary.js` with synthetic fixtures, not against production data.


---

## v0.33 — Net worth: assets, liabilities and target (session 83)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-470 | Aggregation arithmetic (synthetic) | Run `buildNetWorth` over fixtures with hand-computed totals | `assets.total`, `liabilities.total`, `netWorth`, `targetEligible`, `target.delta` all exact | pass | 2026-09-07 |
| TC-471 | Archived holdings excluded (synthetic) | Fixture with `is_archived: true` | Contributes nothing to any group or total | pass | 2026-09-07 |
| TC-472 | Linked holding not double counted (synthetic) | Holding with `linked_account_id` plus its account | Counted once, from the account row only | pass | 2026-09-07 |
| TC-473 | Credit surplus is not an asset (synthetic) | `credit` account with positive balance | Contributes 0 to liabilities; never added to assets | pass | 2026-09-07 |
| TC-474 | Currency isolation (synthetic) | USD holding present while building INR | Absent from the INR block; USD gets its own block | pass | 2026-09-07 |
| TC-475 | Quantity x price valuation (synthetic) | Holding with `quantity` 330, `unit_price` 1200 | Valued 396000; flat `value` ignored | pass | 2026-09-07 |
| TC-476 | Components render | SSR-render 21 cases incl. negative net worth, unset target, empty group, 0/1/3-point trend | All render without throwing; trend hidden below 2 points | pass | 2026-09-07 |
| TC-477 | Holding form states | Render form open in a real DOM: add, edit-quantity, edit-flat | Add shows "Add holding" + no Delete; edit-qty pre-fills 330/1200 with "off target" checked; edit-flat shows `2,50,000` | pass | 2026-09-07 |
| TC-491 | **Anon cannot read holdings** | `curl "$VITE_SUPABASE_URL/rest/v1/holdings?select=*" -H "apikey: $ANON"` | `42501 permission denied` (was: 48 rows leaked) | pass | 2026-09-10 |
| TC-492 | **Anon cannot read net_worth_snapshots** | Same probe on `net_worth_snapshots` | `42501 permission denied` | pass | 2026-09-10 |
| TC-493 | **Anon cannot read contribution_plans** | Same probe on `contribution_plans` | `42501 permission denied` | pass | 2026-09-10 |
| TC-494 | Migration applied | Probe the three tables + `user_profiles.net_worth_target` | All present | pass | 2026-09-10 |
| TC-495 | Signed-in Worth tab still works after REVOKE | Sign in, open `/worth`, add and edit a holding | Holdings load; add/edit/delete succeed | not-run | |
| TC-478 | Pre-migration degradation | Open `/worth` before `add_net_worth.sql` is applied | Live account figures + migration hint; no blank screen, no thrown error | not-run | |
| TC-488 | Production loads | `GET https://savings-tracker-azure.vercel.app/` | 200 | pass | 2026-09-07 |
| TC-489 | SPA rewrite on a new route | `GET .../worth` directly (no file exists server-side) | 200 via `vercel.json` rewrite | pass | 2026-09-07 |
| TC-490 | New build is live | `GET .../assets/NetWorthPage-joBS0FN5.js` | 200 — the deployed bundle contains the Worth tab | pass | 2026-09-07 |
| TC-479 | Post-migration empty state | Apply SQL, reload `/worth` | Five groups with `+` buttons; zero-state headline | not-run | |
| TC-480 | Add a holding per group | Use each group's `+` | Group pre-selected; subtotal and net worth update | not-run | |
| TC-481 | Target and exclusion | Set target and date; flag one holding off target | Eligible drops by exactly that value; % and delta follow | not-run | |
| TC-482 | Reprice a quantity holding | Edit unit price | Value, subtotal, net worth and delta all move together | not-run | |
| TC-483 | Credit account as liability | Add a `credit` account with a negative balance | Appears under short-term liabilities; lowers net worth | not-run | |
| TC-484 | Snapshot write | Visit `/worth`, reload | One row per period; revisiting overwrites rather than appending | not-run | |
| TC-485 | No unbounded ledger read | Watch the network panel on `/worth` | No unbounded `transactions` query; snapshots capped at 24 rows | not-run | |
| TC-486 | Five tabs at 375px | Mobile viewport | Segmented tabs do not wrap or clip | not-run | |
| TC-487 | Summary card | Visit `/worth`, return to Month | Net worth card appears above Balances and links to `/worth` | not-run | |

**Note:** TC-470…TC-477 are `pass` — verified against the real modules with
synthetic fixtures (arithmetic in Node, components via `vite build --ssr` +
`renderToStaticMarkup`, the form in a real browser DOM). TC-478 onward are
`not-run`: they need sign-in and an applied migration, both the user's to do.

---

## v0.34 — Bottom quick-nav bar (session 84)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-496 | Bar geometry at 375px | Render `BottomNav` and measure | 4 equal 93.75px columns; grid exactly 72px (`4.5rem`); flush to viewport bottom; `z-index: 40`; nothing wraps | pass | 2026-09-20 |
| TC-497 | Content clears the bar | Scroll the Ledger to the very bottom on mobile | Last row fully visible above the bar (`.app-main` reserves `4.5rem`) | not-run | |
| TC-498 | Centre + opens the form | From Month, tap + | Navigates to Ledger and opens Add transaction; `?new=1` is gone from the URL afterwards | not-run | |
| TC-499 | Form does not reopen | Open via +, then close it | Form stays closed; no reopen on later renders (`closeForm` clears the param) | not-run | |
| TC-500 | Active state | Visit each of Month / Worth / Ledger | Only the current one is accent-coloured | pass | 2026-09-20 |
| TC-501 | Auto-hide on modals | Open each of the five `hideBottomNav` modals | Bar slides fully off-screen, `pointer-events: none`, `aria-hidden="true"`; returns on close. **`RecurringTransactionForm`, `CategoryTransactionsModal` and `HoldingForm` have never been seen with a visible bar** | partial | 2026-09-20 |
| TC-502 | Toasts clear the bar | Trigger a toast (e.g. delete a transaction) | Toast sits above the bar, not behind it | not-run | |
| TC-503 | No bar on login | Open signed out | No bottom bar (it lives inside `AppShell`) | pass | 2026-09-20 |
| TC-504 | No bar on desktop | Open at ≥1024px | Bar hidden (`lg:hidden`); `SidebarNav` used instead | not-run | |
| TC-505 | Both navs at 375px | Authenticated screen on a 375px viewport | Five top pills and the four-slot bar both fit; vertical squeeze acceptable | not-run | |
| TC-506 | Install banner sits on the bar | iOS Safari with the install prompt showing | Banner rests directly on top of the bar, not floating above empty space | not-run | |

**Note:** TC-496 / TC-500 / TC-503 are `pass` — measured by rendering the real
component in a browser DOM at 375px. TC-501 is `partial`: the hide/show cycle
was proven against the real `useBottomNavAutoHide` hook with a stand-in modal,
but not against the five actual modals. Everything else needs sign-in.

---

## v0.35 — Goal Tracker Mobile redesign, part 1 (session 85)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-507 | Today rows (synthetic) | `buildTodayRows` over mixed fixtures | Today's non-transfer rows for the currency only; newest first; net = −2352.20 | pass | 2026-09-20 |
| TC-508 | Transfers excluded from Today | Fixture with a transfer dated today | Absent from rows and from net | pass | 2026-09-20 |
| TC-509 | Delta maths | `percentDelta` up / down / equal / no baseline | 18.2, −67, 0, `null` | pass | 2026-09-20 |
| TC-510 | Delta badge semantics | Render spend ▲, goals ▼, income ▲ | Spend ▲ and goals ▼ warm; income ▲ green; zero and null render nothing | pass | 2026-09-20 |
| TC-511 | Composition maths | `buildComposition` over fixtures | Assets = fixed+liquid; percentages sum to 100; liquid = spendable | pass | 2026-09-20 |
| TC-512 | Snapshot delta | `snapshotDelta` with 1 vs 2+ snapshots | `null` with one; 1.4% and prior period with two | pass | 2026-09-20 |
| TC-513 | Net worth spark degrades | Render composition with 0 / 1 / 6 snapshots | Spark hidden below 2; "Apr – Sep" label at 6 | pass | 2026-09-20 |
| TC-519 | Redesign live per chunk | Fetch the deployed `AuthenticatedRoutes` and `NetWorthPage` chunks and grep for the new strings | `To goals`/`Today` in the first; `spendable today`/`Personal`/`Owed` in the second | pass | 2026-09-20 |
| TC-514 | Today list with real data | Sign in, open Month on a day with entries | Rows match the day's ledger; net agrees | not-run | |
| TC-515 | Delta badges with real data | Sign in, open Month with a populated previous month | Badges appear after the month paints, never before | not-run | |
| TC-516 | Delta badges cost | Watch the network panel on first Month paint | Previous-month query fires only after the visible month resolves | not-run | |
| TC-517 | Composition with real holdings | Sign in, open Worth | Band proportions match Assets / Personal / Owed; spendable = liquid | not-run | |
| TC-518 | Overall view unaffected | Switch Month → Overall | No Today list, no badges, no previous-month query | not-run | |

**Note:** TC-507…TC-513 are `pass` — verified against the real modules with
synthetic fixtures via `vite build --ssr`. TC-514 onward need sign-in.

---

## v0.36 — Goal Tracker Mobile redesign, part 2 (session 86)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-520 | Goals aggregate (synthetic) | `buildGoalsOverview` over 5 INR + 1 USD goal | 15%, ₹1,20,000 of ₹7,75,000, 2 funded / 3 not started; USD excluded | pass | 2026-09-20 |
| TC-521 | Funding by month (synthetic) | `buildFundingByMonth` 6 months | 6 buckets, last = Sep, Sep total 90,000, average over funded months only | pass | 2026-09-20 |
| TC-522 | Spend by day (synthetic) | `buildSpendByDay` mixed fixtures | 30 bars; expenses only; other currency excluded; max ratio = 1 | pass | 2026-09-20 |
| TC-523 | Day net excludes transfers | `dayNet` on a day with a transfer | −2,485 (transfer ignored, income netted) | pass | 2026-09-20 |
| TC-524 | New components render | SSR-render all three, plus empty states | Render without throwing; all three hide entirely when empty | pass | 2026-09-20 |
| TC-528 | All three screens live per chunk | Grep the deployed `HomePage`, `TransactionsPage` and `GoalDetailModal` chunks | Each contains its own new string | pass | 2026-09-20 |
| TC-525 | Goals header with real data | Sign in, open Goals | Percent and counts match the cards below | not-run | |
| TC-526 | Funding chart with real data | Sign in, open a funded goal | Bars match its contribution history; average plausible | not-run | |
| TC-527 | Ledger chart + day nets | Sign in, open Ledger | Chart total equals the month's spend; each day's net matches its rows | not-run | |

**Note:** TC-520…TC-524 are `pass` — verified against the real modules with
synthetic fixtures via `vite build --ssr`. TC-525 onward need sign-in.

---

## v0.37 — Log sheet, Compare with, dark mode (session 87)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-529 | Theme resolution | `resolveTheme` for light/dark/auto under both media states | auto follows the OS; explicit values win; unknown falls back to auto | pass | 2026-09-20 |
| TC-530 | Preference loading | absent / corrupt JSON / unknown values | Defaults returned; invalid values rejected; valid kept | pass | 2026-09-20 |
| TC-531 | Date chips round-trip | Today/Yesterday across month and year boundaries | Label and written `yyyy-MM-dd` always agree; `day_of_month` slice intact | pass | 2026-09-20 |
| TC-532 | Dark tokens resolve | Computed style on probes with dark active | Ramp inverted, alpha modifiers work, ink tiers derived | pass | 2026-09-20 |
| TC-533 | `text-white` not regressed | Computed colour of `text-white` in dark | `rgb(255,255,255)`; no `white:` key in the config | pass | 2026-09-20 |
| TC-534 | No flash before paint | Store dark, hard reload | Dark from the first painted frame; boot screen dark | pass | 2026-09-20 |
| TC-535 | Light unchanged | Store light, reload | Identical to pre-change light theme | pass | 2026-09-20 |
| TC-536 | Auto follows OS | Store auto with system dark | `dark` class applied | pass | 2026-09-20 |
| TC-541 | Dark mode live in production | Grep the deployed HTML, CSS chunk, SettingsRoutes and TransactionForm chunks | Pre-paint script, `.dark`/`--slate-900`/`--ink`, `Appearance`, `Yesterday` each present | pass | 2026-09-20 |
| TC-537 | Dark sweep, signed in | Sign in; view Month, Goals, Goal detail, Ledger, Log sheet (both steps), Worth, Settings, a modal, a toast | No light-on-light text, no glowing tints, no invisible borders | not-run | |
| TC-538 | Category/goal colour chips in dark | Any screen using `COLOR_PALETTES` | Chips legible on a dark ground (light-only classes, left alone deliberately) | not-run | |
| TC-539 | Log sheet additions | Open Add transaction | Today/Yesterday/Pick date work; account hint shows the right balance; Repeat toggles | not-run | |
| TC-540 | Compare with | Switch to Last year; open Month | Badges compare against the same month a year earlier | not-run | |

**Note:** TC-529…TC-536 are `pass` — helpers via `vite build --ssr`, theming by
computed style in a real browser, and the flash test by hard reload. TC-537
onward need sign-in.

---

## v0.38 — Category heatmap, sparklines, comparatives (session 88)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-542 | **Sub-category budget regression** | `buildMonthlySummary` with `monthly_budget` on a child category | Budget attaches to the row (5000, not 0); `expenseBudgetTotal` unchanged at 13000 | pass | 2026-09-28 |
| TC-543 | Day × category matrix | `buildCategoryDayMatrix` over fixtures | Rows sorted desc; same-day txs merge; income, other currency and savings excluded; shares sum to 100 | pass | 2026-09-28 |
| TC-544 | Ratio is global, not per row | Two categories, different maxima | A cell's ratio is against the global max, so equal amounts render identically in any row | pass | 2026-09-28 |
| TC-545 | Comparison join keeps both sides | Category in current only, and in previous only | New flagged `isNew` with null delta; departed survives as `isGone` with total 0 and prevTotal kept | pass | 2026-09-28 |
| TC-546 | No categorical hue in heatmap cells | Render the heatmap and grep the markup | No palette hex present — cells use the sequential ramp only | pass | 2026-09-28 |
| TC-547 | Component edge cases | Empty, single category, 12 categories, single data point, both themes | All render; single point draws a dot not a line; empty states show a message | pass | 2026-09-28 |
| TC-548 | Palette validation | Run the dataviz validator on the committed hexes | Light ALL CHECKS PASS; dark no worse than the documented floor | pass | 2026-09-28 |
| TC-553 | Charts + palette live in production | Grep the deployed chart and palette chunks | `By day`/`Heatmap`/`Trends` present; new `#2a78d6` present, old `#6366f1` absent; remaining old hexes trace to Celebration confetti only | pass | 2026-09-28 |
| TC-549 | Three modes with real data | Sign in, open Summary, switch Tiles / Heatmap / Trends | Each renders; switcher persists across reload | not-run | |
| TC-550 | Heatmap with a real category count | Sign in, open the heatmap on a busy month | Rows legible; horizontal scroll works; no clipped tooltip | not-run | |
| TC-551 | Comparatives with real data | Sign in with a populated previous period | Per-category deltas appear; budget shows on the face | not-run | |
| TC-552 | Private-mode preference write | Open in a private window, change chart type | No crash; preference just doesn't persist | not-run | |

**Note:** TC-542…TC-548 are `pass` — verified against the real modules with
synthetic fixtures via `vite build --ssr`, plus the validator and screenshots in
both themes. TC-549 onward need sign-in.

## v0.39 — Category icons, 44px chips, Goals + Summary (session 89)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-554 | Icon defaults | `defaultIconForName` over the 12 starter + 5 goal-preset names; collision names | Intended icon each; "Insurance premium" → umbrella, "Credit card bill" → card | pass | 2026-10-10 |
| TC-555 | Icon fallback | `getCategoryIconId` with bogus stored id / goal-linked / savings / null | name default / target / piggy / tag | pass | 2026-10-10 |
| TC-556 | Period days, start day 25 | `buildPeriodDays(2026,10,25)` + matrix with a 3 Nov expense | 25 Oct → 24 Nov, 31 columns, 3 Nov in column 10 | pass | 2026-10-10 |
| TC-557 | Saved + cash flow | `groupSummariesByCurrency` fixture | Saved = category + goal savings; cashFlow = income − spent; savings excluded from expenses | pass | 2026-10-10 |
| TC-558 | Top movers | `buildTopMovers` with changed, unchanged, new, gone | Ordered by absolute change; unchanged dropped; new/gone flagged | pass | 2026-10-10 |
| TC-559 | Goal completion + sort + currencies | `isGoalComplete` at 100 / 99.99; `sortGoals` 4 modes; per-currency overview | Exactly 100 completes; sorts correct; INR and USD separate | pass | 2026-10-10 |
| TC-560 | Backdated contribution | `contributionTimestamp` today / past / bad; funding bucket | Today → DB default; past keeps its date; lands in its month | pass | 2026-10-10 |
| TC-561 | 44px chips, no overflow | Component harness, Chromium 375 + 390, light + dark | Every Log sheet chip and icon cell ≥ 44px; no horizontal scroll; no page errors | pass | 2026-10-10 |
| TC-562 | Card pace + overview render | SSR render of on-track / behind / overdue cards, overview, funding | Pace text per state; bar uses `fill` hex; both currencies; "₹60k" not "₹60T" | pass | 2026-10-10 |
| TC-563 | Backdated Add money in production | Sign in, Goals → Add money dated last month | Contribution saves (RLS accepts `created_at`); appears in last month's funding bar and Summary | not-run | |
| TC-564 | Icon picker saves | Sign in, Settings › Categories, tap a chip, pick an icon, save | Icon persists after reload and shows on Ledger rows | not-run | |
| TC-565 | Summary with real data | Sign in, open Summary on a month with a previous period | Net + savings rate; Biggest changes rows open their transactions; income list expands | not-run | |
| TC-566 | Compare with sync | Change Compare with in Settings, switch to Month without reload | Deltas and "vs" label follow immediately | not-run | |
| TC-567 | Goals completed + sort | Sign in with a funded-to-100% goal; change sort | Goal in Completed with "Reached" date; sort persists after reload | not-run | |

## v0.40 — Pastel 12-colour chips, merged mobile top bar (session 90)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-568 | Palette integrity | Assert all 12 palettes' fields and fallbacks | Every field present; each new id falls back to a base id; goal/account pickers = 6 | pass | 2026-10-12 |
| TC-569 | Colour fallback without migration | Mocked insert/update returning `23514` for a new colour | One retry with the base colour; `colorFellBack` set; base colours insert once; migrated DB keeps the new colour | pass | 2026-10-12 |
| TC-570 | Pastel chip states | SSR-render idle and selected `CategoryChip` | Idle `bg-{h}-50`; selected `bg-{h}-100` + `ring-{h}-500` + ✓ | pass | 2026-10-12 |
| TC-571 | Chips at 375/390, both themes | Harness: Log sheet with all 12 hues; Settings › Categories | ≥ 44px; no overflow; text contrast ≥ 4.5:1 (measured 6.84 light, 7.3 dark) | pass | 2026-10-12 |
| TC-572 | Merged header | Harness: PageHeader on all five routes, with Goals/Worth actions | One row, 56–58px; active tab is the large title and fully visible; h1 retained | pass | 2026-10-12 |
| TC-573 | New colour, signed in, before migration | Settings › Categories: add a category with Pink | Saves as Rose; toast names `add_more_category_colors.sql` | not-run | |
| TC-574 | New colour after migration | Run the SQL, add a Teal category | Saves as Teal; chip and charts show teal | not-run | |
| TC-575 | Header on a real phone | Open each tab on iOS Safari | Swipe works; active tab scrolls into view; safe-area respected | not-run | |

## v0.41 — Goals as categories in the Add transaction picker (session 91)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-576 | Expense saved to a goal, signed in | Add → ₹ amount → pick only a goal → Save | Activity row labelled with the goal; goal progress rises; Summary counts it under Saved, not Spent | not-run | |
| TC-577 | Goal and category clear each other | Harness: pick goal, then a category | Only the category stays selected; submit carries no goalId | pass | 2026-10-12 |
| TC-578 | Goal-only submit payload | Harness: pick goal, Save | `category_id: null`, `goalId` set, no validation error | pass | 2026-10-12 |
| TC-579 | Income still needs a category | Harness: Income, pick goal only, Save | "Select a category"; optional goal row shown, no "Save to a goal" row | pass | 2026-10-12 |
| TC-580 | Preview line | Harness: ₹5,000 on a goal at 40% of ₹1,00,000 | "Saves to Bali trip · 40% → 45%" | pass | 2026-10-12 |

## v0.42 — Frequent categories row (session 92)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-581 | Frequent ranking | node: `buildFrequentCategories` over fixtures | Count desc, tie → most recent; once-used, unknown and null ids dropped; max 6; `[]` for empty/null input | pass | 2026-10-28 |
| TC-582 | Same-name chips | `frequentChipLabel` with "Other" under Food and Bills | "Food · Other"; unique names get no label | pass | 2026-10-28 |
| TC-583 | Frequent row layout | Harness 375px, light + dark, 12 categories with usage | Row first, above "Save to a goal"; 6 chips ≥ 44px; goal category excluded; no overflow | pass | 2026-10-28 |
| TC-584 | Both copies select | Harness: tap Groceries in the Frequent row | Both Groceries chips `aria-pressed="true"` | pass | 2026-10-28 |
| TC-585 | Row hidden when it should be | Harness: empty usage; editing; Transfer. Then Income | No row in the first three; Income shows its own (Salary) | pass | 2026-10-28 |
| TC-586 | Real usage, signed in | Open Add; then save an expense in a new category twice and reopen | Most-used categories from the last 90 days lead; the new one appears after its second use | not-run | |

## v0.43 — Native date pickers (session 93)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-587 | Goal end date tap target | Harness 375px touch: `elementFromPoint` at the field centre; tap | The date input; it takes focus and the calendar opens | pass | 2026-11-04 |
| TC-588 | Pick and save | Harness: Edit goal, pick 2027-03-15, Save changes | Shows "Mon, 15 Mar 2027 / Tap to change"; payload `end_date: '2027-03-15'` | pass | 2026-11-04 |
| TC-589 | Field a11y and look | Harness light + dark; new goal | `getByLabel('End date')` resolves; ≥ 44px; placeholder "Pick an end date"; no overflow | pass | 2026-11-04 |
| TC-590 | Overdue goal edit | Harness: goal ending 2026-01-31, rename, Save; then set 2026-02-01 | Saves with old date (old code: 0 saves); past changed date → "End date must be in the future" | pass | 2026-11-04 |
| TC-591 | Transaction "Pick date" chip | Harness: tap point, pick 2026-10-02, Today, re-pick, Save | Tap lands on the input; chip shows "Oct 2, 2026"; Today resets it; payload date 2026-10-02 | pass | 2026-11-04 |
| TC-592 | Real iPhone | Goals → Edit → tap end date; Add → Pick date | Native picker opens; chosen date saves | not-run | |

## v0.44 — Frequent row up to 12 (session 94)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-593 | Cap of 12 | node: 15 categories used 2…16× | 12 returned, most-used first; single uses dropped; `{ limit: 6 }` still gives 6 | pass | 2026-11-13 |
| TC-594 | 12-chip row layout | Harness 375px light + dark, 15 used categories + a goal | 12 chips, ≥ 44px, above "Save to a goal", goal category excluded, no overflow | pass | 2026-11-13 |

## v0.45 — a deleted goal stays deleted (session 95)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-595 | Delete during a slow refresh | Harness (mocked data): 5 goals including completed IND Money; start a 1.2 s refresh, delete IND Money, wait | Goal gone and stays gone; summary 14% · ₹88,000 of ₹6,50,000, 0 completed (old code: comes back at 27% / 1 completed) | pass | 2026-12-07 |
| TC-596 | Foreground refresh | Harness: remove a goal server-side; hidden → visible after 31 s; then hidden 5 s → visible | List and summary update after 31 s; no fetch after 5 s | pass | 2026-12-07 |
| TC-597 | Two real devices | Delete a goal on the phone; switch to the open iPad tab after more than 30 s | Goal and summary update without a reload | not-run | |

## v0.46 — Ledger Savings filter (session 96)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-598 | Filter split | Harness 375px light + dark: Food, Rent, Equity SIP, goal-linked PPF, Salary, transfer; tap each chip | Expense = Lunch, Rent; Savings = SIP, PPF; Income = Salary; All = everything; no overflow | pass | 2026-12-07 |
| TC-599 | No extra query | Same, watch fetches | Savings reuses the `expense` slot (fetches: all, expense, income, transfer) | pass | 2026-12-07 |
| TC-600 | Real data | Ledger → Savings for a month with SIPs and goal top-ups | Only savings rows; Expense shows the rest | not-run | |

## v0.47 — Garmin connection beta (session 97)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-601 | Sign-in required | Call `createHandler` with no / forged JWT, and with DELETE | 401 `not_signed_in` ×2, 405; Garmin never called | pass | 2026-12-13 |
| TC-602 | Key missing | Env without `GARMIN_PERSONAL_API_KEY` | 503 `garmin_not_configured`; Garmin never called | pass | 2026-12-13 |
| TC-603 | Key rejected | Fake Garmin token endpoint → 401 | 502 `garmin_key_invalid`; `health_sync_state.last_error` set | pass | 2026-12-13 |
| TC-604 | Tables missing | Fake Supabase returns `PGRST205` | 409 `migration_missing` | pass | 2026-12-13 |
| TC-605 | Sync twice | Fake Garmin with 30 days + 2 activities (one from 2025); sync, then sync again | Run 1: 2026-11-14…2026-12-13, 30 day rows, 1 workout, 12 Dec = 8,421 steps / 7h00 sleep / score 81 / RHR 58 / HRV 47. Run 2: 1 day, still 30 + 1 rows, one sync-state row, token fetched once | pass | 2026-12-13 |
| TC-606 | Probe | `GET ?probe=1&today=2026-12-13` | Checks for 12 Dec with status + field names; response has no values and no token | pass | 2026-12-13 |
| TC-607 | Page states | Harness 375px light + dark: filled, empty, not configured, key invalid, tables missing | Correct message and setup steps; no overflow; Sync now 44px; no console errors | pass | 2026-12-13 |
| TC-608 | Auto-sync | Same harness | Auto-sync runs for empty / not configured / key invalid (stale), not for fresh or tables-missing | pass | 2026-12-13 |
| TC-611 | Endpoint check button | Harness 375px dark: tap Check Garmin endpoints, then Copy details | One line per endpoint (status · fields / items); clipboard holds date + field names; label turns to Copied; no overflow | pass | 2026-12-13 |
| TC-609 | Real endpoints | After deploy + key: Garmin (beta) → Check Garmin endpoints → Copy details | Every check 200; field names match `mapDaily` / `mapActivity` | pass | 2026-12-14 (user report from the phone) |
| TC-610 | Real numbers | Sync now; compare yesterday and the last workout with the Garmin Connect app | Steps, sleep, resting HR, last workout match | pass | 2026-12-14 (user report from the phone) |
| TC-613 | Partial sync | Fake Garmin: HRV → 429 on the second run | `ok` + `partial`; `datasets.hrv = rate_limited`; other data saved; HRV from run 1 kept | pass | 2026-12-14 |
| TC-614 | All rate-limited | Fake Garmin: every endpoint 429 | `garmin_rate_limited` with datasets; failure logged | pass | 2026-12-14 |
| TC-615 | History import | Fake Garmin with 230 activities | Offset 100 → 200 → complete on the short page; no duplicate workouts | pass | 2026-12-14 |
| TC-616 | Log + no migration | 12 syncs; then a state table without the new columns | Log keeps the newest 10; sync still works on base columns | pass | 2026-12-14 |
| TC-617 | healthStats | Node unit tests | Sports, pace/speed, buckets across a year boundary, cumulative, calendar, streak, missing raw fields | pass | 2026-12-14 |
| TC-618 | Health screens | Harness 375px light + dark: Today, Daily stats (partial), Activities, Activity (run / strength / missing), Progress, empty account | Layout per design; dashed "Not synced yet" tiles; no overflow; no console errors | pass | 2026-12-14 |
| TC-619 | Sync screen states | Harness: ok, partial, failed, expiring, no-details migration, setup, empty | Correct hero, actions and rows; no overflow | pass | 2026-12-14 |
| TC-620 | Bottom bar + Add sheet | Harness: + → Income; open Health then Money | Form opens with Income / Transfer preselected; Health and Money `aria-current` correct; Money returns to the last money tab | pass | 2026-12-14 |
| TC-621 | Real Health data | After deploy + migration: Today, a day, an activity vs the Garmin Connect app; Sync screen after a sync | Numbers match; per-dataset rows and Recent syncs filled | pass | 2026-12-14 (user report from the phone) |
| TC-622 | Production after Health deploy | `GET /api/garmin/sync` (no token); `/`, `/health`, `/health/sync`, `/health/activities`, `/settings/health`, `/goals`; the Health chunks | 401 `not_signed_in`; each path 200 HTML; chunks `application/javascript` | pass | 2026-12-14 |
| TC-612 | API route + deep links after rewrite change | Production: `GET /api/garmin/sync` (no token); `GET /settings/health`, `/settings/recurring`, `/goals` | 401 `not_signed_in` JSON; each path 200 HTML (TC-52 still holds) | pass | 2026-12-13 |

## v0.49 — Health phase 2: goals, weight, manual workouts (session 99)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-623 | healthGoals | Node unit tests | Windows (week / month / year / date), titles, preview, sport filter, behind / on track / done / not started / missed, per-week lines, steps and sleep averages, weight losing / gaining / wrong way / none, sort, group, Today pick, steps target | pass | 2026-12-14 |
| TC-624 | Goals tab | Harness 375px light + dark: mixed goals, no goals, no migration | Summary + segment bar; cards with status edge and real-number lines; Not started list; Finished collapsed; setup card without the migration; no overflow, no console errors | pass | 2026-12-14 |
| TC-625 | New goal sheet | Every metric × period; Weight; Sleep + Date; create Run 80 km a month | Preview sentence per combination; weight offers Year / Date only and prefills the latest weight; the new goal appears on the tab | pass | 2026-12-14 |
| TC-626 | Log weight | + → Log weight; Daily stats → + Log weight; no migration | Saved; a second save that day replaces it; setup note and disabled save without the migration | pass | 2026-12-14 |
| TC-627 | Manual workout | + → Add a workout by hand (run 5 km); Edit; Delete | Opens the new activity; Source "Added by hand"; Distance, Time, Avg pace, Avg HR, Calories only; edit sheet opens; delete returns to Activities; "By hand" badge in the list | pass | 2026-12-14 |
| TC-628 | Remove goal | Tap a goal → Remove goal → confirm | Archived; summary count drops | pass | 2026-12-14 |
| TC-629 | Today + Daily stats | Harness with goals | Goals card (2, behind first) or "Set a fitness goal"; Weight tile "Logged <day>"; steps goal from a steps goal | pass | 2026-12-14 |
| TC-630 | Real phase-2 data | After deploy + migration, on the phone: create a goal, log a weight, add a workout by hand | Saved; goal progress matches the Garmin numbers | not run | — |

## v0.50 — Garmin owner lock (session 100)

| ID | Test | Steps | Expected | Result | Date |
|----|------|-------|----------|--------|------|
| TC-631 | Other login refused | `npm test`: owner set, other user's JWT; POST sync, GET `?probe=1`, and with the key unset | 403 `garmin_not_owner` each time; Garmin never called; no table reads or writes | pass | 2026-12-15 |
| TC-632 | Owner not set | `npm test`: no / blank `GARMIN_OWNER_USER_ID`, owner and other JWT | 503 `garmin_owner_not_set` with the caller's own id only; Garmin never called; no writes | pass | 2026-12-15 |
| TC-633 | Owner still syncs | `npm test`: owner id in upper case with spaces; sync and probe | 200 `ok`; token and daily summary fetched; sync state written for the owner's id; probe 200 | pass | 2026-12-15 |
| TC-634 | Real lock | After `GARMIN_OWNER_USER_ID` is set and the deploy: Sync now as the owner, then as another login | Owner syncs as before; the other login sees "Garmin is not set up for this account" and gets no rows | not run | — |
