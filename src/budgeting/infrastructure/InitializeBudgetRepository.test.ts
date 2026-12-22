import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { repositoryImplementations } from '../../shared/infrastructure/persistence/repositoryTestAdapters'
import { Account } from '../domain/Account'
import type { AccountRepository } from '../domain/AccountRepository'
import type { BudgetRepository } from '../domain/BudgetRepository'
import { OpenBudget } from '../domain/OpenBudget'
import { InMemoryAccountRepository } from './InMemoryAccountRepository'
import { InMemoryBudgetRepository } from './InMemoryBudgetRepository'

interface Repositories {
  budgets: BudgetRepository
  accounts: AccountRepository
}

const implementations = repositoryImplementations<Repositories>(
  () => {
    const accounts = new InMemoryAccountRepository()
    return { budgets: new InMemoryBudgetRepository(accounts), accounts }
  },
  async (db) => {
    const { DexieBudgetRepository } = await import('./DexieBudgetRepository')
    const { DexieAccountRepository } = await import('./DexieAccountRepository')
    return { budgets: new DexieBudgetRepository(db), accounts: new DexieAccountRepository(db) }
  },
)

function initialBudget(month = FiscalMonth.of(2026, 12)): OpenBudget {
  return OpenBudget.create(month, [], [], [Account.residual('other', 'Other')])
}

describe.each(implementations)('Initial budget storage ($name)', ({ create }) => {
  let repositories: Repositories
  let cleanup: () => Promise<void>

  beforeEach(async () => {
    const fixture = await create()
    repositories = fixture.repository
    cleanup = fixture.cleanup
  })

  afterEach(async () => {
    await cleanup?.()
  })

  it('creates the first budget and the residual account together', async () => {
    const budget = initialBudget()

    await repositories.budgets.initialize(budget)
    const current = await repositories.budgets.getCurrent()
    const accounts = await repositories.accounts.list()

    expect(current).toEqual(budget)
    expect(accounts).toEqual([budget.residualAccount])
  })

  it('never overwrites an existing closed budget', async () => {
    const budget = initialBudget()
    const closed = budget.close([], new Date('2026-12-31T12:00:00Z')).budget
    await repositories.budgets.saveClosed(closed)

    const initialization = repositories.budgets.initialize(initialBudget(budget.period.next()))

    await expect(initialization).rejects.toThrow()
    expect(await repositories.budgets.getClosed(budget.period)).toEqual(closed)
    expect(await repositories.accounts.list()).toEqual([])
  })

  it('does not replace an existing account catalog', async () => {
    const existing = Account.capped('food', 'Food', Money.fromCents(10000))
    await repositories.accounts.save(existing)

    const initialization = repositories.budgets.initialize(initialBudget())

    await expect(initialization).rejects.toThrow()
    expect(await repositories.accounts.list()).toEqual([existing])
    expect(await repositories.budgets.getCurrent()).toBeNull()
  })

  it('leaves neither budget nor accounts when account identifiers collide', async () => {
    const period = FiscalMonth.of(2026, 12)
    const budget = OpenBudget.create(period, [], [], [
      Account.residual('other', 'Other'),
      Account.capped('other', 'Food', Money.fromCents(10000)),
    ])

    const initialization = repositories.budgets.initialize(budget)

    await expect(initialization).rejects.toThrow()
    expect(await repositories.budgets.getCurrent()).toBeNull()
    expect(await repositories.accounts.list()).toEqual([])
  })

  it('allows only one concurrent initialization', async () => {
    const first = initialBudget()
    const second = initialBudget(first.period.next())

    const results = await Promise.allSettled([
      repositories.budgets.initialize(first),
      repositories.budgets.initialize(second),
    ])

    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1)
    expect(await repositories.accounts.list()).toHaveLength(1)
    expect(await repositories.budgets.getCurrent()).not.toBeNull()
  })
})
