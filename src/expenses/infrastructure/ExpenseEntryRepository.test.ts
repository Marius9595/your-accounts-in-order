import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { repositoryImplementations } from '../../shared/infrastructure/persistence/repositoryTestAdapters'
import { Account } from '../../budgeting/domain/Account'
import type { BudgetRepository } from '../../budgeting/domain/BudgetRepository'
import { OpenBudget } from '../../budgeting/domain/OpenBudget'
import { InMemoryBudgetRepository } from '../../budgeting/infrastructure/InMemoryBudgetRepository'
import type { ExpenseEntryRepository } from '../domain/ExpenseEntryRepository'
import type { ExpenseRepository } from '../domain/ExpenseRepository'
import { Transaction } from '../domain/Transaction'
import { InMemoryExpenseEntryRepository } from './InMemoryExpenseEntryRepository'
import { InMemoryExpenseRepository } from './InMemoryExpenseRepository'

interface Fixture {
  budgets: BudgetRepository
  expenses: ExpenseRepository
  entries: ExpenseEntryRepository
}

const implementations = repositoryImplementations<Fixture>(
  () => {
    const budgets = new InMemoryBudgetRepository()
    const expenses = new InMemoryExpenseRepository()
    return { budgets, expenses, entries: new InMemoryExpenseEntryRepository(budgets, expenses) }
  },
  async (db) => {
    const { DexieBudgetRepository } = await import('../../budgeting/infrastructure/DexieBudgetRepository')
    const { DexieExpenseRepository } = await import('./DexieExpenseRepository')
    const { DexieExpenseEntryRepository } = await import('./DexieExpenseEntryRepository')
    return {
      budgets: new DexieBudgetRepository(db),
      expenses: new DexieExpenseRepository(db),
      entries: new DexieExpenseEntryRepository(db),
    }
  },
)

describe.each(implementations)('ExpenseEntryRepository ($name)', ({ create }) => {
  let fixture: Fixture
  let cleanup: () => Promise<void>
  const period = FiscalMonth.of(2026, 12)

  beforeEach(async () => {
    const created = await create()
    fixture = created.repository
    cleanup = created.cleanup
    await fixture.budgets.initialize(OpenBudget.create(period, [], [], [
      Account.residual('other'),
      Account.capped('food', 'Food', Money.fromCents(10000)),
      Account.capped('old', 'Old', Money.zero()).archive(),
    ]))
  })

  afterEach(async () => { await cleanup?.() })

  function expense(id: string, accountId = 'food') {
    return Transaction.create(id, Money.fromCents(1250), accountId, period, new Date('2026-12-10T12:00:00Z'), 'Lunch')
  }

  it('creates an expense for an active account', async () => {
    const transaction = expense('one')

    await fixture.entries.create(transaction)

    expect(await fixture.expenses.listByPeriod(period)).toEqual([transaction])
  })

  it('rejects unknown and archived accounts without storing expenses', async () => {
    const unknown = expense('one', 'missing')
    const archived = expense('two', 'old')

    const results = await Promise.allSettled([fixture.entries.create(unknown), fixture.entries.create(archived)])

    expect(results.map((result) => result.status)).toEqual(['rejected', 'rejected'])
    expect(await fixture.expenses.listByPeriod(period)).toEqual([])
  })

  it('rejects duplicate identifiers without replacing the original expense', async () => {
    const original = expense('one')
    await fixture.entries.create(original)
    const duplicate = original.editAmount(Money.fromCents(2000))

    const createDuplicate = fixture.entries.create(duplicate)

    await expect(createDuplicate).rejects.toThrow(RangeError)
    expect(await fixture.expenses.get(original.id)).toEqual(original)
  })

  it('rejects expenses in a closed period without changing the historical snapshot', async () => {
    const budget = await fixture.budgets.getOpen(period)
    if (!budget) throw new Error('Missing test budget')
    const closed = budget.close([], new Date('2026-12-31T12:00:00Z')).budget
    await fixture.budgets.closeMonth(closed, budget.openNextMonth(period.next()))

    const createExpense = fixture.entries.create(expense('one'))

    await expect(createExpense).rejects.toThrow(RangeError)
    expect(await fixture.expenses.listByPeriod(period)).toEqual([])
    expect(await fixture.budgets.getClosed(period)).toEqual(closed)
  })
})
