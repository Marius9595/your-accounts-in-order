import { describe, expect, it } from 'vitest'
import { InMemoryAccountRepository } from '../infrastructure/InMemoryAccountRepository'
import { InMemoryBudgetRepository } from '../infrastructure/InMemoryBudgetRepository'
import { InitializeBudget } from './InitializeBudget'

describe('InitializeBudget', () => {
  it('starts the current local month with a named residual account', async () => {
    const accounts = new InMemoryAccountRepository()
    const budgets = new InMemoryBudgetRepository(accounts)
    const initialize = new InitializeBudget(
      budgets,
      { now: () => new Date(2026, 11, 12) },
      { generate: () => 'residual-id' },
    )

    await initialize.execute('Other')
    const budget = await budgets.getCurrent()

    expect(budget?.period.toKey()).toBe('2026-12')
    expect(budget?.residualAccount.id).toBe('residual-id')
    expect((await accounts.list())[0]?.name).toBe('Other')
  })
})
