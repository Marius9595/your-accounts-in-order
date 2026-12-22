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
      Account.savings('savings', 'Savings', Money.zero()),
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

  it('allows expenses against the savings account even with zero allocation', async () => {
    const transaction = expense('savings-expense', 'savings')

    await fixture.entries.create(transaction)

    expect(await fixture.expenses.get(transaction.id)).toEqual(transaction)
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

  it('updates and removes an expense in the open budget', async () => {
    const original = expense('one')
    await fixture.entries.create(original)

    const updated = await fixture.entries.change('one', (current) => current.editAmount(Money.fromCents(2500)).editAccount('other'))
    const stored = await fixture.expenses.get('one')
    await fixture.entries.remove('one')

    expect(updated.amount.cents).toBe(2500)
    expect(stored?.accountId).toBe('other')
    expect(await fixture.expenses.get('one')).toBeNull()
  })

  it('allows retaining an archived account but rejects reassignment to one', async () => {
    const archived = expense('archived', 'old')
    const active = expense('active')
    await fixture.expenses.save(archived)
    await fixture.entries.create(active)

    const retained = await fixture.entries.change('archived', (current) => current.editDescription('Updated'))
    const reassign = fixture.entries.change('active', (current) => current.editAccount('old'))

    expect(retained.description).toBe('Updated')
    await expect(reassign).rejects.toThrow(RangeError)
    expect(await fixture.expenses.get('active')).toEqual(active)
  })

  it('preserves both concurrent changes to an expense', async () => {
    await fixture.entries.create(expense('one'))

    await Promise.all([
      fixture.entries.change('one', (current) => current.editAmount(Money.fromCents(3000))),
      fixture.entries.change('one', (current) => current.editDescription('Updated')),
    ])
    const stored = await fixture.expenses.get('one')

    expect(stored?.amount.cents).toBe(3000)
    expect(stored?.description).toBe('Updated')
  })

  it('rejects changing the identity or period of an expense', async () => {
    const original = expense('one')
    await fixture.entries.create(original)
    const moved = Transaction.create('one', original.amount, 'food', period.next(), new Date('2027-01-01T12:00:00Z'), 'Moved')

    const changeId = fixture.entries.change('one', () => expense('two'))
    const changePeriod = fixture.entries.change('one', () => moved)

    await expect(changeId).rejects.toThrow(RangeError)
    await expect(changePeriod).rejects.toThrow(RangeError)
    expect(await fixture.expenses.get('one')).toEqual(original)
  })

  it('rejects invalid dates and missing expenses without changing stored data', async () => {
    const original = expense('one')
    await fixture.entries.create(original)

    const invalid = fixture.entries.change('one', (current) => current.editDate(new Date('2027-01-01T12:00:00Z')))
    const missingEdit = fixture.entries.change('missing', (current) => current)
    const missingRemove = fixture.entries.remove('missing')

    await expect(invalid).rejects.toThrow(RangeError)
    await expect(missingEdit).rejects.toThrow(RangeError)
    await expect(missingRemove).rejects.toThrow(RangeError)
    expect(await fixture.expenses.get('one')).toEqual(original)
  })

  it('rejects editing or removing a closed-month expense', async () => {
    const original = expense('one')
    await fixture.entries.create(original)
    const budget = await fixture.budgets.getOpen(period)
    if (!budget) throw new Error('Missing test budget')
    const closed = budget.close([original], new Date('2026-12-31T12:00:00Z')).budget
    await fixture.budgets.saveClosed(closed)
    await fixture.budgets.saveOpen(budget.openNextMonth(period.next()))

    const edit = fixture.entries.change('one', (current) => current.editDescription('Changed'))
    const remove = fixture.entries.remove('one')

    await expect(edit).rejects.toThrow(RangeError)
    await expect(remove).rejects.toThrow(RangeError)
    expect(await fixture.expenses.get('one')).toEqual(original)
    expect(await fixture.budgets.getClosed(period)).toEqual(closed)
  })

  it('rejects expenses in a closed period without changing the historical snapshot', async () => {
    const budget = await fixture.budgets.getOpen(period)
    if (!budget) throw new Error('Missing test budget')
    const closed = budget.close([], new Date('2026-12-31T12:00:00Z')).budget
    await fixture.budgets.saveClosed(closed)
    await fixture.budgets.saveOpen(budget.openNextMonth(period.next()))

    const createExpense = fixture.entries.create(expense('one'))

    await expect(createExpense).rejects.toThrow(RangeError)
    expect(await fixture.expenses.listByPeriod(period)).toEqual([])
    expect(await fixture.budgets.getClosed(period)).toEqual(closed)
  })
})
