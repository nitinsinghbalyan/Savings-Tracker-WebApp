import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import RupeeIcon from '../components/icons/RupeeIcon'
import { useAuth } from '../hooks/useAuth'
import { useAppData } from '../context/AppDataContext'
import { useProfile } from '../hooks/useProfile'
import { useAccounts } from '../hooks/useAccounts'
import { useCategories } from '../hooks/useCategories'
import { useTransactions } from '../hooks/useTransactions'
import { buildSpendByDay, dayNet } from '../lib/monthlySummary'
import { formatMoney } from '../lib/format'
import { contributionTimestamp, percentComplete, savedAmount } from '../lib/contributions'
import { ensureGoalCategory } from '../lib/goalCategory'
import { useToast } from '../hooks/useToast'
import { useGoals } from '../hooks/useGoals'
import { getCategoryUsage, groupTransactionsByDate, formatTransactionDateLabel, getPeriodForDate } from '../lib/transactions'
import { buildGoalContributionFromTransaction, buildGoalLinkedTransactionIds, isSavingsExpense, shouldHighlightSavingsOrGoal } from '../lib/transactionGoal'
import PageHeader from '../components/PageHeader'
import MonthPicker from '../components/MonthPicker'
import TransactionRow, { TransactionTableHeader } from '../components/TransactionRow'
import SpentByDayChart from '../components/SpentByDayChart'

const TransactionForm = lazy(() => import('../components/TransactionForm'))
const Celebration = lazy(() => import('../components/Celebration'))

const FILTER_TYPES = [
  { value: '', label: 'All' },
  { value: 'expense', label: 'Expense' },
  { value: 'savings', label: 'Savings' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
]

// "Savings" and "Expense" split the same expense rows, the way the Month
// summary does: an expense in a savings category, or linked to a goal, is
// savings and not spending. Both read the server's `expense` slot, so switching
// between them needs no new fetch.
const QUERY_TYPE_FOR_FILTER = { savings: 'expense' }

const PAGE_SIZES = [10, 50, 100]

function parseMonthParam(value) {
  if (!value || !/^\d{4}-\d{2}$/.test(value)) return null
  const [year, month] = value.split('-').map(Number)
  if (!year || month < 1 || month > 12) return null
  return { year, month }
}

export default function TransactionsPage({ isTabActive = true }) {
  const toast = useToast()
  const navigate = useNavigate()
  const { user, authReady } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const now = new Date()

  const { consumeRecurringPosted, bootstrapping, createRecurringTransaction, refreshCategories } =
    useAppData()

  useEffect(() => {
    if (!isTabActive) return
    const posted = consumeRecurringPosted()
    if (posted > 0) {
      toast.success(`Posted ${posted} recurring transaction${posted === 1 ? '' : 's'}`)
    }
  }, [isTabActive, consumeRecurringPosted, toast])

  const monthFromUrl = parseMonthParam(searchParams.get('month'))
  const [year, setYear] = useState(monthFromUrl?.year ?? now.getFullYear())
  const [month, setMonth] = useState(monthFromUrl?.month ?? now.getMonth() + 1)
  const [filterType, setFilterType] = useState('')
  const [pageSize, setPageSize] = useState(10)
  const [page, setPage] = useState(1)
  const [celebrationMessage, setCelebrationMessage] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingTx, setEditingTx] = useState(null)

  const dataReady = Boolean(user) && authReady && !bootstrapping
  const { profile } = useProfile({ enabled: dataReady })
  const { accounts } = useAccounts({ enabled: dataReady })
  const { categories } = useCategories({ enabled: dataReady })
  const { goals, addContribution } = useGoals({ enabled: dataReady })

  // Wait for profile so month_start_day is stable (avoids cache-key thrash)
  const monthStartDay = profile?.month_start_day ?? 1
  const defaultCurrency = profile?.default_currency ?? 'INR'
  const txEnabled = dataReady && Boolean(profile)

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.kind === 'expense'),
    [categories],
  )
  const incomeCategories = useMemo(
    () => categories.filter((c) => c.kind === 'income'),
    [categories],
  )

  const {
    transactions,
    initialLoading,
    stale,
    error,
    refetch,
    createTransaction,
    updateTransaction,
    deleteTransaction,
  } = useTransactions({
    // Fetch whenever Activity is mounted (mount-on-visit). Don't gate on isTabActive
    // or the first "All" load can stay empty until a chip change remounts the query.
    enabled: txEnabled,
    year,
    month,
    monthStartDay,
    type: QUERY_TYPE_FOR_FILTER[filterType] ?? (filterType || undefined),
  })

  useEffect(() => {
    if (!isTabActive || !txEnabled || !stale) return
    refetch()
  }, [isTabActive, txEnabled, stale, refetch])

  const goalLinkedTxIds = useMemo(
    () => buildGoalLinkedTransactionIds(transactions, goals),
    [transactions, goals],
  )

  // Declared after goalLinkedTxIds, which it reads (error-history.md: a
  // derived value above its source throws at render and blanks the tab).
  const visibleTransactions = useMemo(() => {
    if (filterType !== 'savings' && filterType !== 'expense') return transactions
    const wantSavings = filterType === 'savings'
    return transactions.filter(
      (tx) => isSavingsExpense(tx, goalLinkedTxIds) === wantSavings,
    )
  }, [transactions, filterType, goalLinkedTxIds])

  const totalPages = Math.max(1, Math.ceil(visibleTransactions.length / pageSize))

  const paginatedTransactions = useMemo(() => {
    const start = (page - 1) * pageSize
    return visibleTransactions.slice(start, start + pageSize)
  }, [visibleTransactions, page, pageSize])

  const groups = useMemo(
    () => groupTransactionsByDate(paginatedTransactions),
    [paginatedTransactions],
  )

  useEffect(() => {
    setPage(1)
  }, [year, month, filterType, pageSize])

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  useEffect(() => {
    const parsed = parseMonthParam(searchParams.get('month'))
    if (!parsed) return
    setYear(parsed.year)
    setMonth(parsed.month)
  }, [searchParams])

  useEffect(() => {
    if (!formOpen) return
    const path = window.location.pathname.replace(/\/+$/, '') || '/'
    if (path === '/goals' || path === '/transactions') return
    const month = searchParams.get('month')
    navigate(month ? `/transactions?month=${month}` : '/transactions', { replace: true })
  }, [formOpen, navigate, searchParams])

  // The bottom bar's centre + navigates here with ?new=1. Derived rather than
  // synced through an effect, so opening costs no extra render pass.
  const addFromUrl = Boolean(searchParams.get('new'))
  const showTransactionForm = formOpen || addFromUrl
  // Category use for the Add sheet's "Frequent" row, refetched on each open so
  // it reflects the last save. A failure just leaves the row out.
  const [categoryUsage, setCategoryUsage] = useState([])
  const addSheetOpen = showTransactionForm && !editingTx
  useEffect(() => {
    if (!addSheetOpen || !dataReady) return undefined
    let cancelled = false
    getCategoryUsage()
      .catch(() => [])
      .then((rows) => {
        if (!cancelled) setCategoryUsage(rows)
      })
    return () => {
      cancelled = true
    }
  }, [addSheetOpen, dataReady])

  const handleMonthChange = useCallback(
    (y, m) => {
      setYear(y)
      setMonth(m)
      const monthKey = `${y}-${String(m).padStart(2, '0')}`
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          next.set('month', monthKey)
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const handleSubmit = useCallback(
    async (data, id, options = {}) => {
      if (id) {
        await updateTransaction(id, data)
        toast.success('Transaction updated')
        return
      }

      // An expense saved "to a goal" arrives without a category: file it under
      // the goal's own savings category (created on first use), exactly as
      // Goals → Add money does. Without the goal↔category migration the snapshot
      // still labels it with the goal's name.
      let txData = data
      const pickedGoal = options.goalId ? goals.find((g) => g.id === options.goalId) : null
      if (pickedGoal && data.type === 'expense' && !data.category_id) {
        const goalCategory = await ensureGoalCategory(pickedGoal).catch(() => null)
        if (goalCategory?.id) refreshCategories({ background: true }).catch(() => {})
        txData = {
          ...data,
          category_id: goalCategory?.id ?? null,
          category_name: goalCategory?.name ?? pickedGoal.name,
          category_color: goalCategory?.color ?? pickedGoal.color ?? 'indigo',
          category_is_savings: true,
        }
      }

      const tx = await createTransaction({ ...txData, goal_id: options.goalId || undefined })

      const period = getPeriodForDate(data.transaction_date, monthStartDay)
      if (period.year !== year || period.month !== month) {
        handleMonthChange(period.year, period.month)
      }
      // Leave the filter only if the new row would be hidden by it.
      if (filterType) {
        const newIsSavings =
          data.type === 'expense' &&
          (Boolean(options.goalId) ||
            Boolean(txData.category_is_savings) ||
            Boolean(categories.find((c) => c.id === txData.category_id)?.is_savings))
        const stillVisible =
          filterType === 'savings'
            ? newIsSavings
            : filterType === 'expense'
              ? data.type === 'expense' && !newIsSavings
              : filterType === data.type
        if (!stillVisible) setFilterType('')
      }

      let appliedGoal = false
      if (options.goalId) {
        const goal = goals.find((g) => g.id === options.goalId)
        const account = accounts.find((a) => a.id === data.account_id)
        if (!goal) {
          toast.error('Goal not found — transaction saved without goal contribution')
        } else {
          try {
            const contribution = await buildGoalContributionFromTransaction({
              goal,
              amount: data.amount,
              accountCurrency: account?.currency ?? defaultCurrency,
              note: data.note,
              transactionType: data.type,
            })
            if (!contribution.amount || contribution.amount <= 0) {
              throw new Error('Converted goal amount must be greater than 0')
            }
            await addContribution(contribution.goalId, contribution.amount, contribution.note, tx.id, {
              createdAt: contributionTimestamp(data.transaction_date),
            })
            appliedGoal = true
            // Same celebration as Goals → Add money; this path never fired it.
            const target = Number(goal.target_amount) || 0
            if (
              target > 0 &&
              percentComplete(goal) < 100 &&
              savedAmount(goal) + contribution.amount >= target
            ) {
              setCelebrationMessage(`You reached your ${goal.name} goal!`)
            }
          } catch (err) {
            toast.error(
              err instanceof Error ? err.message : 'Transaction saved but goal contribution failed',
            )
          }
        }
      }

      let recurringSet = false
      if (options.recurring && data.type !== 'transfer') {
        try {
          await createRecurringTransaction({
            type: data.type,
            amount: data.amount,
            account_id: data.account_id,
            category_id: data.category_id,
            transfer_to_account_id: null,
            note: data.note,
            frequency: options.recurring.frequency ?? 'monthly',
            interval_count: options.recurring.interval_count ?? 1,
            start_date: options.recurring.start_date ?? data.transaction_date,
            day_of_month: options.recurring.day_of_month ?? null,
            end_date: null,
            is_paused: false,
          })
          recurringSet = true
        } catch (err) {
          toast.error(
            err instanceof Error
              ? err.message
              : 'Transaction saved but recurring rule failed',
          )
        }
      }

      if (appliedGoal && recurringSet) {
        toast.success('Transaction added · goal + recurring set')
      } else if (appliedGoal) {
        toast.success('Transaction added and applied to goal')
      } else if (recurringSet) {
        toast.success('Transaction added · recurring set')
      } else {
        toast.success('Transaction added')
      }
    },
    [
      updateTransaction,
      createTransaction,
      createRecurringTransaction,
      monthStartDay,
      year,
      month,
      handleMonthChange,
      filterType,
      categories,
      goals,
      accounts,
      defaultCurrency,
      addContribution,
      refreshCategories,
      toast,
    ],
  )

  const handleDelete = useCallback(
    async (tx) => {
      if (!window.confirm('Delete this transaction?')) return
      try {
        await deleteTransaction(tx.id)
        toast.success('Transaction deleted')
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to delete')
      }
    },
    [deleteTransaction, toast],
  )

  // Artboard 1e "Spent by day". Reads the month already in the cache; it must
  // never widen the query (F-87, session 46).
  const ledgerCurrency = profile?.default_currency ?? 'INR'
  const daysInMonth = new Date(year, month, 0).getDate()
  const spendByDay = useMemo(
    () => buildSpendByDay(transactions ?? [], ledgerCurrency, daysInMonth),
    [transactions, ledgerCurrency, daysInMonth],
  )
  const todayDay =
    new Date().getFullYear() === year && new Date().getMonth() + 1 === month
      ? new Date().getDate()
      : null

  const openAddForm = useCallback(() => {
    setEditingTx(null)
    setFormOpen(true)
  }, [])

  const openEditForm = useCallback((t) => {
    setEditingTx(t)
    setFormOpen(true)
  }, [])

  const closeForm = useCallback(() => {
    setFormOpen(false)
    setEditingTx(null)
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('new')
        next.delete('type')
        return next
      },
      { replace: true },
    )
  }, [setSearchParams])

  const handleFormError = useCallback((msg) => toast.error(msg), [toast])

  const showSkeleton = initialLoading

  const filterChips = (
    <div className="flex flex-wrap gap-2">
      {FILTER_TYPES.map((f) => (
        <button
          key={f.value || 'all'}
          type="button"
          onClick={() => setFilterType(f.value)}
          className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset transition lg:text-sm ${
            filterType === f.value
              ? 'bg-brand-600 text-white ring-brand-600'
              : 'bg-surface text-slate-600 ring-slate-200'
          }`}
        >
          {f.label}
        </button>
      ))}
    </div>
  )

  const paginationBar =
    visibleTransactions.length > 0 ? (
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-surface px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <span className="text-slate-500">Show</span>
          {PAGE_SIZES.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => setPageSize(size)}
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset transition ${
                pageSize === size
                  ? 'bg-brand-600 text-white ring-brand-600'
                  : 'bg-surface text-slate-600 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {size}
            </button>
          ))}
          <span className="text-slate-500">
            · {(page - 1) * pageSize + 1}–
            {Math.min(page * pageSize, visibleTransactions.length)} of{' '}
            {visibleTransactions.length}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="btn-secondary px-3 py-1.5 text-sm disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm font-medium text-slate-700">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="btn-secondary px-3 py-1.5 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    ) : null

  const transactionList = showSkeleton ? (
    <div className="card animate-pulse space-y-3">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-12 rounded-lg bg-slate-100" />
      ))}
    </div>
  ) : groups.length === 0 ? (
    <section className="rounded-2xl border border-dashed border-slate-300 bg-surface px-4 py-12 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
        <RupeeIcon className="h-7 w-7" />
      </span>
      <h2 className="mt-4 text-lg font-semibold text-slate-900">
        {transactions.length === 0 ? 'No transactions' : 'No matching transactions'}
      </h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
        {transactions.length === 0
          ? 'Record expenses, income, or transfers between your accounts.'
          : filterType === 'savings'
            ? 'Nothing saved this month. Savings are expenses in a savings category or added to a goal.'
            : 'Try a different type filter or month.'}
      </p>
      {transactions.length === 0 ? (
        <button type="button" onClick={openAddForm} className="btn-primary mt-6 px-5">
          <Plus className="h-4 w-4" />
          Add transaction
        </button>
      ) : filterType ? (
        <button
          type="button"
          onClick={() => setFilterType('')}
          className="btn-secondary mt-6 px-5"
        >
          Show all types
        </button>
      ) : null}
    </section>
  ) : (
    <div className="space-y-4">
      {groups.map(({ date, items }) => (
        <section key={date} className="card overflow-hidden">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              {formatTransactionDateLabel(date)}
            </h3>
            {(() => {
              const net = dayNet(items, ledgerCurrency)
              if (net === 0) return null
              return (
                <span
                  className={`n text-[11px] ${net > 0 ? 'text-positive' : 'text-ink-faint'}`}
                >
                  {net > 0 ? '+' : '−'}
                  {formatMoney(Math.abs(net), ledgerCurrency)}
                </span>
              )
            })()}
          </div>
          <TransactionTableHeader />
          <div className="divide-y divide-slate-100">
            {items.map((tx) => (
              <TransactionRow
                key={tx.id}
                transaction={tx}
                highlightSavingsOrGoal={shouldHighlightSavingsOrGoal(tx, goalLinkedTxIds)}
                onEdit={openEditForm}
                onDelete={handleDelete}
              />
            ))}
          </div>
        </section>
      ))}
      {paginationBar}
    </div>
  )

  const activityBody = (
    <div className="space-y-4">
      <div className="card flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <MonthPicker year={year} month={month} onChange={handleMonthChange} />
        {filterChips}
      </div>

      {error && <p className="alert-error">{error}</p>}
      {transactionList}
    </div>
  )

  return (
    <>
      <PageHeader title="Activity">
        <div className="flex items-center gap-2">
          <Link
            to="/settings/recurring"
            className="hidden rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-200 lg:inline-flex"
          >
            Recurring
          </Link>
          <button
          type="button"
          onClick={openAddForm}
          className="btn-primary hidden px-4 lg:inline-flex"
        >
          <Plus className="h-4 w-4" />
          Add transaction
        </button>
        </div>
      </PageHeader>

      <main className="page-container space-y-4">
        <SpentByDayChart
          spend={spendByDay}
          currency={ledgerCurrency}
          todayDay={todayDay}
        />
        {activityBody}
      </main>

      {showTransactionForm && (
        <Suspense fallback={null}>
          <TransactionForm
            open={showTransactionForm}
            onClose={closeForm}
            transaction={editingTx}
            accounts={accounts}
            expenseCategories={expenseCategories}
            incomeCategories={incomeCategories}
            goals={goals}
            categoryUsage={categoryUsage}
            defaultCurrency={defaultCurrency}
            initialType={searchParams.get('type') ?? 'expense'}
            onSubmit={handleSubmit}
            onError={handleFormError}
          />
        </Suspense>
      )}

      {celebrationMessage && (
        <Suspense fallback={null}>
          <Celebration message={celebrationMessage} onDone={() => setCelebrationMessage(null)} />
        </Suspense>
      )}
    </>
  )
}
