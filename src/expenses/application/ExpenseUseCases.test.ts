import { describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { InMemoryExpenseRepository } from '../infrastructure/InMemoryExpenseRepository'
import { RegisterExpense } from './RegisterExpense'
import { UpdateExpense } from './UpdateExpense'
import { DeleteExpense } from './DeleteExpense'
import { SearchExpenses } from './SearchExpenses'

describe('Expense use cases', () => {
  it('registers, updates, searches and deletes an expense', async () => {
    const expenses = new InMemoryExpenseRepository()
    const period = FiscalMonth.of(2026, 12)
    const register = new RegisterExpense(
      expenses,
      { now: () => new Date('2026-12-20T12:00:00Z') },
      { generate: () => 'tx-1' },
    )
    const update = new UpdateExpense(expenses)
    const search = new SearchExpenses(expenses)
    const deleteExpense = new DeleteExpense(expenses)

    const registered = await register.execute(
      Money.fromEuros(42.5),
      'food',
      period,
      'Supermercado',
    )

    await update.execute(registered.id, { description: 'Compra semanal' })
    const found = await search.execute('compra')
    await deleteExpense.execute(registered.id)
    const remaining = await search.listByPeriod(period)

    expect(found).toHaveLength(1)
    expect(found[0].description).toBe('Compra semanal')
    expect(remaining).toHaveLength(0)
  })
})
