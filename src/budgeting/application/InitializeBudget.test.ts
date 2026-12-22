import { describe, expect, it } from 'vitest'
import { InMemoryAccountRepository } from '../infrastructure/InMemoryAccountRepository'
import { InMemoryBudgetRepository } from '../infrastructure/InMemoryBudgetRepository'
import { InitializeBudget } from './InitializeBudget'

describe('InitializeBudget', () => {
  it('starts the current local month with residual and protected zero-allocation savings accounts', async () => {
    const accounts = new InMemoryAccountRepository()
    const budgets = new InMemoryBudgetRepository(accounts)
    const ids = ['residual-id', 'savings-id']
    const initialize = new InitializeBudget(
      budgets,
      { now: () => new Date(2026, 11, 12) },
      { generate: () => {
        const id = ids.shift()
        if (!id) throw new Error('Missing test id')
        return id
      } },
    )

    await initialize.execute('Other', 'Savings')
    const budget = await budgets.getCurrent()

    expect(budget?.period.toKey()).toBe('2026-12')
    expect(budget?.residualAccount.id).toBe('residual-id')
    expect((await accounts.list())[0]?.name).toBe('Other')
    const savings = (await accounts.list()).find((account) => account.isSavings)
    expect(savings?.id).toBe('savings-id')
    expect(savings?.allocation).toEqual({ kind: 'CAPPED', limit: expect.objectContaining({ cents: 0 }) })
    expect(budget?.accounts.find((account) => account.id === 'savings-id')).toEqual(savings)
  })
})
