import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { repositoryImplementations } from '../../shared/infrastructure/persistence/repositoryTestAdapters'
import { Transaction } from '../../expenses/domain/Transaction'
import type { ExpenseEntryRepository } from '../../expenses/domain/ExpenseEntryRepository'
import type { ExpenseRepository } from '../../expenses/domain/ExpenseRepository'
import { InMemoryExpenseEntryRepository } from '../../expenses/infrastructure/InMemoryExpenseEntryRepository'
import { InMemoryExpenseRepository } from '../../expenses/infrastructure/InMemoryExpenseRepository'
import type { AccountBudgetRepository } from '../application/AccountBudgetRepository'
import { Account } from '../domain/Account'
import type { AccountRepository } from '../domain/AccountRepository'
import type { BudgetRepository } from '../domain/BudgetRepository'
import { FixedObligation } from '../domain/FixedObligation'
import { Income } from '../domain/Income'
import { ClosingDataChangedError, type MonthClosingRepository } from '../domain/MonthClosingRepository'
import { OpenBudget } from '../domain/OpenBudget'
import { InMemoryBudgetRepository } from './InMemoryBudgetRepository'
import { InMemoryAccountRepository } from './InMemoryAccountRepository'
import { InMemoryAccountBudgetRepository } from './InMemoryAccountBudgetRepository'
import { InMemoryMonthClosingRepository } from './InMemoryMonthClosingRepository'

interface Fixture {
  budgets: BudgetRepository
  accounts: AccountRepository
  accountBudget: AccountBudgetRepository
  expenses: ExpenseRepository
  entries: ExpenseEntryRepository
  closing: MonthClosingRepository
}

const implementations = repositoryImplementations<Fixture>(
  () => {
    const accounts = new InMemoryAccountRepository()
    const budgets = new InMemoryBudgetRepository(accounts)
    const expenses = new InMemoryExpenseRepository()
    return { budgets, accounts, accountBudget: new InMemoryAccountBudgetRepository(budgets), expenses, entries: new InMemoryExpenseEntryRepository(budgets, expenses), closing: new InMemoryMonthClosingRepository(budgets, expenses) }
  },
  async (db) => {
    const { DexieBudgetRepository } = await import('./DexieBudgetRepository')
    const { DexieExpenseRepository } = await import('../../expenses/infrastructure/DexieExpenseRepository')
    const { DexieExpenseEntryRepository } = await import('../../expenses/infrastructure/DexieExpenseEntryRepository')
    const { DexieMonthClosingRepository } = await import('./DexieMonthClosingRepository')
    const { DexieAccountRepository } = await import('./DexieAccountRepository')
    const { DexieAccountBudgetRepository } = await import('./DexieAccountBudgetRepository')
    return { budgets: new DexieBudgetRepository(db), accounts: new DexieAccountRepository(db), accountBudget: new DexieAccountBudgetRepository(db), expenses: new DexieExpenseRepository(db), entries: new DexieExpenseEntryRepository(db), closing: new DexieMonthClosingRepository(db) }
  },
)

describe.each(implementations)('MonthClosingRepository ($name)', ({ create }) => {
  const period = FiscalMonth.of(2026, 12)
  const closedAt = new Date('2026-12-31T12:00:00Z')
  let fixture: Fixture
  let cleanup: () => Promise<void>

  function expense(id: string, cents: number) {
    return Transaction.create(id, Money.fromCents(cents), 'food', period, new Date('2026-12-15T12:00:00Z'), 'Shopping')
  }

  beforeEach(async () => {
    const created = await create()
    fixture = created.repository
    cleanup = created.cleanup
    await fixture.budgets.initialize(OpenBudget.create(period,
      [Income.create('salary', 'Salary', Money.fromCents(200000))],
      [
        FixedObligation.recurring('rent', 'Rent', Money.fromCents(80000), 'PAID'),
        FixedObligation.installment('last', 'Last', Money.fromCents(10000), 1),
        FixedObligation.installment('loan', 'Loan', Money.fromCents(5000), 2, 'PAID'),
      ],
      [Account.residual('other'), Account.capped('food', 'Food', Money.fromCents(20000)), Account.capped('old', 'Old', Money.zero()).archive()],
    ))
  })

  afterEach(async () => { await cleanup?.() })

  it('previews and atomically closes with expenses, rollover and active accounts', async () => {
    await fixture.entries.create(expense('expense', 1250))
    const preview = await fixture.closing.preview(period)

    const result = await fixture.closing.close(period, preview.revision, closedAt)

    expect(preview.report.surplus.cents).toBe(103750)
    expect(preview.pendingPayments.cents).toBe(10000)
    expect(result.report.finishedObligations.map((obligation) => obligation.id)).toEqual(['last'])
    expect(result.report.monthlyLiquidityReleased.cents).toBe(10000)
    expect((await fixture.budgets.getClosed(period))?.surplus.cents).toBe(103750)
    expect(result.open.accounts.map((account) => account.id)).toEqual(['other', 'food'])
    expect(result.open.incomes[0].amount.cents).toBe(200000)
    expect(result.open.obligations.map((item) => [item.id, item.isPaid, item.schedule])).toEqual([
      ['rent', false, { kind: 'RECURRING' }],
      ['loan', false, { kind: 'INSTALLMENT', remainingPayments: 1 }],
    ])
    expect(await fixture.expenses.listByPeriod(period)).toHaveLength(1)
  })

  it('rejects stale previews after expenses change without closing the month', async () => {
    const preview = await fixture.closing.preview(period)
    await fixture.entries.create(expense('new', 100))

    const close = fixture.closing.close(period, preview.revision, closedAt)

    await expect(close).rejects.toBeInstanceOf(ClosingDataChangedError)
    expect(await fixture.budgets.getClosed(period)).toBeNull()
    expect(await fixture.budgets.getOpen(period.next())).toBeNull()
    expect(await fixture.budgets.getOpen(period)).not.toBeNull()
  })

  it('can reactivate an archived account after closing without changing history', async () => {
    const preview = await fixture.closing.preview(period)
    await fixture.closing.close(period, preview.revision, closedAt)

    await fixture.accountBudget.change('old', (account) => account.reactivate())

    expect((await fixture.accounts.get('old'))?.status).toBe('ACTIVE')
    expect((await fixture.budgets.getOpen(period.next()))?.accounts.find((account) => account.id === 'old')?.status).toBe('ACTIVE')
    expect((await fixture.budgets.getClosed(period))?.accounts.find((account) => account.id === 'old')?.status).toBe('ARCHIVED')
  })

  it('rejects stale previews after budget changes without losing those changes', async () => {
    const preview = await fixture.closing.preview(period)
    await fixture.budgets.changeOpen(period, (budget) => OpenBudget.create(budget.period,
      [Income.create('salary', 'New salary', Money.fromCents(210000))], budget.obligations, budget.accounts))

    const close = fixture.closing.close(period, preview.revision, closedAt)

    await expect(close).rejects.toBeInstanceOf(ClosingDataChangedError)
    expect((await fixture.budgets.getOpen(period))?.totalIncome().cents).toBe(210000)
    expect(await fixture.budgets.getClosed(period)).toBeNull()
  })

  it('allows only one concurrent closing and preserves the snapshot', async () => {
    const preview = await fixture.closing.preview(period)

    const results = await Promise.allSettled([
      fixture.closing.close(period, preview.revision, closedAt),
      fixture.closing.close(period, preview.revision, closedAt),
    ])

    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1)
    expect(await fixture.budgets.getClosed(period)).not.toBeNull()
    expect(await fixture.budgets.getOpen(period.next())).not.toBeNull()
  })

  it('does not overwrite an existing next budget', async () => {
    const preview = await fixture.closing.preview(period)
    const budget = await fixture.budgets.getOpen(period)
    if (!budget) throw new Error('Missing test budget')
    const existing = budget.openNextMonth(period.next()).close([], closedAt).budget
    await fixture.budgets.saveClosed(existing)

    const close = fixture.closing.close(period, preview.revision, closedAt)

    await expect(close).rejects.toThrow(RangeError)
    expect(await fixture.budgets.getClosed(period.next())).toEqual(existing)
    expect(await fixture.budgets.getClosed(period)).toBeNull()
  })

  it('does not partially close when the closing timestamp is invalid', async () => {
    const preview = await fixture.closing.preview(period)

    const close = fixture.closing.close(period, preview.revision, new Date('invalid'))

    await expect(close).rejects.toThrow(RangeError)
    expect(await fixture.budgets.getOpen(period)).not.toBeNull()
    expect(await fixture.budgets.getClosed(period)).toBeNull()
    expect(await fixture.budgets.getOpen(period.next())).toBeNull()
  })

  it('serializes a concurrent expense against closing without omitting it from a successful snapshot', async () => {
    const preview = await fixture.closing.preview(period)

    const [closed, added] = await Promise.allSettled([
      fixture.closing.close(period, preview.revision, closedAt),
      fixture.entries.create(expense('new', 100)),
    ])

    expect(closed.status === 'fulfilled' && added.status === 'fulfilled').toBe(false)
    if (closed.status === 'fulfilled') expect(await fixture.expenses.listByPeriod(period)).toEqual([])
    if (added.status === 'fulfilled') expect(await fixture.budgets.getOpen(period)).not.toBeNull()
  })
})
