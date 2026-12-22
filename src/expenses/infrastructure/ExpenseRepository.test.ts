import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { repositoryImplementations } from '../../shared/infrastructure/persistence/repositoryTestAdapters'
import type { ExpenseRepository } from '../domain/ExpenseRepository'
import { Transaction } from '../domain/Transaction'
import { InMemoryExpenseRepository } from './InMemoryExpenseRepository'

const implementations = repositoryImplementations<ExpenseRepository>(
  () => new InMemoryExpenseRepository(),
  async (db) => {
    const { DexieExpenseRepository } = await import('./DexieExpenseRepository')
    return new DexieExpenseRepository(db)
  },
)

describe.each(implementations)('ExpenseRepository ($name)', ({ create }) => {
  let repository: ExpenseRepository
  let cleanup: () => Promise<void>

  beforeEach(async () => {
    const fixture = await create()
    repository = fixture.repository
    cleanup = fixture.cleanup
  })

  afterEach(async () => {
    await cleanup?.()
  })

  it('returns null for an unknown expense', async () => {
    const id = 'missing'

    const expense = await repository.get(id)

    expect(expense).toBeNull()
  })

  it('stores expenses and searches by period, text and account', async () => {
    const december = FiscalMonth.of(2026, 12)
    const january = december.next()
    const food = Transaction.create('food', Money.fromEuros(42.5), 'food', december, new Date('2026-12-20T12:00:00Z'), 'Supermercado')
    const fuel = Transaction.create('fuel', Money.fromEuros(30), 'fuel', january, new Date('2027-01-03T12:00:00Z'), 'Super gas')
    await repository.save(food)
    await repository.save(fuel)

    const byText = await repository.search(' SUPER ')
    const byAccount = await repository.search('super', 'food')
    const byPeriod = await repository.listByPeriod(december)

    expect(byText.map((expense) => expense.id)).toEqual(['fuel', 'food'])
    expect(byAccount).toEqual([food])
    expect(byPeriod).toEqual([food])
  })

  it('updates and deletes an expense', async () => {
    const transaction = Transaction.create('tx-1', Money.fromEuros(10), 'food', FiscalMonth.of(2026, 12), new Date('2026-12-20T12:00:00Z'), 'Original')
    await repository.save(transaction)
    const updated = transaction.editDescription('Updated')

    await repository.save(updated)
    const stored = await repository.get(transaction.id)
    await repository.delete(transaction.id)
    const removed = await repository.get(transaction.id)

    expect(stored).toEqual(updated)
    expect(removed).toBeNull()
  })
})
