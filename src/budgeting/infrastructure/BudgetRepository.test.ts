import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { repositoryImplementations } from '../../shared/infrastructure/persistence/repositoryTestAdapters'
import { Account } from '../domain/Account'
import type { BudgetRepository } from '../domain/BudgetRepository'
import { FixedObligation } from '../domain/FixedObligation'
import { Income } from '../domain/Income'
import { OpenBudget } from '../domain/OpenBudget'
import { InMemoryBudgetRepository } from './InMemoryBudgetRepository'

const implementations = repositoryImplementations<BudgetRepository>(
  () => new InMemoryBudgetRepository(),
  async (db) => {
    const { DexieBudgetRepository } = await import('./DexieBudgetRepository')
    return new DexieBudgetRepository(db)
  },
)

function createBudget(period: FiscalMonth): OpenBudget {
  return OpenBudget.create(
    period,
    [Income.create('salary', 'Salary', Money.fromEuros(2000))],
    [FixedObligation.installment('loan', 'Loan', Money.fromEuros(65), 2)],
    [Account.residual('residual'), Account.capped('food', 'Food', Money.fromEuros(300))],
  )
}

describe.each(implementations)('BudgetRepository ($name)', ({ create }) => {
  let repository: BudgetRepository
  let cleanup: () => Promise<void>

  beforeEach(async () => {
    const fixture = await create()
    repository = fixture.repository
    cleanup = fixture.cleanup
  })

  afterEach(async () => {
    await cleanup?.()
  })

  it('returns null when the requested budget does not exist', async () => {
    const period = FiscalMonth.of(2026, 12)

    const open = await repository.getOpen(period)
    const closed = await repository.getClosed(period)

    expect(open).toBeNull()
    expect(closed).toBeNull()
  })

  it('finds the open budget even when it is not the current calendar month', async () => {
    const budget = createBudget(FiscalMonth.of(2024, 6))
    await repository.saveOpen(budget)

    const current = await repository.getCurrent()

    expect(current).toEqual(budget)
  })

  it('rejects ambiguous data when more than one budget is open', async () => {
    const first = createBudget(FiscalMonth.of(2026, 12))
    const second = createBudget(first.period.next())
    await repository.saveOpen(first)
    await repository.saveOpen(second)

    const getCurrent = repository.getCurrent()

    await expect(getCurrent).rejects.toThrow('Multiple open budgets')
  })

  it('stores an open budget with its financial details', async () => {
    const budget = createBudget(FiscalMonth.of(2026, 12))

    await repository.saveOpen(budget)
    const stored = await repository.getOpen(budget.period)

    expect(stored).toEqual(budget)
    expect(await repository.getClosed(budget.period)).toBeNull()
  })

  it('applies concurrent open-budget changes without losing either update', async () => {
    const budget = createBudget(FiscalMonth.of(2026, 12))
    await repository.saveOpen(budget)
    const addIncome = (id: string) => repository.changeOpen(budget.period, (current) =>
      OpenBudget.create(current.period, [...current.incomes, Income.create(id, id, Money.fromCents(100))], current.obligations, current.accounts),
    )

    await Promise.all([addIncome('first'), addIncome('second')])
    const stored = await repository.getOpen(budget.period)

    expect(stored?.incomes.map((income) => income.id)).toEqual(expect.arrayContaining(['salary', 'first', 'second']))
    expect(stored?.incomes).toHaveLength(3)
  })

  it('rejects changes to closed budgets and preserves their snapshots', async () => {
    const budget = createBudget(FiscalMonth.of(2026, 12))
    const closed = budget.close([], new Date('2026-12-31T12:00:00Z')).budget
    await repository.saveClosed(closed)

    const change = repository.changeOpen(budget.period, () => budget)

    await expect(change).rejects.toThrow(RangeError)
    expect(await repository.getClosed(budget.period)).toEqual(closed)
  })

  it('rejects moving an open budget to a different period', async () => {
    const budget = createBudget(FiscalMonth.of(2026, 12))
    await repository.saveOpen(budget)

    const change = repository.changeOpen(budget.period, (current) => current.openNextMonth(current.period.next()))

    await expect(change).rejects.toThrow(RangeError)
    expect(await repository.getOpen(budget.period)).toEqual(budget)
    expect(await repository.getOpen(budget.period.next())).toBeNull()
  })

  it('preserves the open budget when a change is rejected', async () => {
    const budget = createBudget(FiscalMonth.of(2026, 12))
    await repository.saveOpen(budget)

    const change = repository.changeOpen(budget.period, () => { throw new RangeError('Invalid change') })

    await expect(change).rejects.toThrow('Invalid change')
    expect(await repository.getOpen(budget.period)).toEqual(budget)
  })

  it('stores and lists only closed budgets', async () => {
    const budget = createBudget(FiscalMonth.of(2026, 12))
    const closed = budget.close([], new Date('2026-12-31T12:00:00Z')).budget
    const next = budget.openNextMonth(budget.period.next())
    await repository.saveOpen(next)

    await repository.saveClosed(closed)
    const stored = await repository.getClosed(budget.period)
    const allClosed = await repository.listClosed()

    expect(stored).toEqual(closed)
    expect(allClosed).toEqual([closed])
    expect(await repository.getOpen(budget.period)).toBeNull()
  })

  it('replaces the open month with its snapshot and opens the next month', async () => {
    const budget = createBudget(FiscalMonth.of(2026, 12))
    const closed = budget.close([], new Date('2026-12-31T12:00:00Z')).budget
    const next = budget.openNextMonth(budget.period.next())
    await repository.saveOpen(budget)

    await repository.closeMonth(closed, next)
    const storedClosed = await repository.getClosed(budget.period)
    const storedNext = await repository.getOpen(next.period)

    expect(storedClosed).toEqual(closed)
    expect(storedNext).toEqual(next)
    expect(await repository.getOpen(budget.period)).toBeNull()
  })
})
