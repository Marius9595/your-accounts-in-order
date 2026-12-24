import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { repositoryImplementations } from '../../shared/infrastructure/persistence/repositoryTestAdapters'
import type { AccountBudgetRepository } from '../application/AccountBudgetRepository'
import { Account } from '../domain/Account'
import type { AccountRepository } from '../domain/AccountRepository'
import type { BudgetRepository } from '../domain/BudgetRepository'
import { OpenBudget } from '../domain/OpenBudget'
import { InMemoryAccountRepository } from './InMemoryAccountRepository'
import { InMemoryBudgetRepository } from './InMemoryBudgetRepository'
import { InMemoryAccountBudgetRepository } from './InMemoryAccountBudgetRepository'

interface Fixture {
  accounts: AccountRepository
  budgets: BudgetRepository
  accountBudget: AccountBudgetRepository
}

const implementations = repositoryImplementations<Fixture>(
  () => {
    const accounts = new InMemoryAccountRepository()
    const budgets = new InMemoryBudgetRepository(accounts)
    return { accounts, budgets, accountBudget: new InMemoryAccountBudgetRepository(budgets) }
  },
  async (db) => {
    const { DexieAccountRepository } = await import('./DexieAccountRepository')
    const { DexieBudgetRepository } = await import('./DexieBudgetRepository')
    const { DexieAccountBudgetRepository } = await import('./DexieAccountBudgetRepository')
    return {
      accounts: new DexieAccountRepository(db),
      budgets: new DexieBudgetRepository(db),
      accountBudget: new DexieAccountBudgetRepository(db),
    }
  },
)

describe.each(implementations)('AccountBudgetRepository ($name)', ({ create }) => {
  let fixture: Fixture
  let cleanup: () => Promise<void>

  beforeEach(async () => {
    const created = await create()
    fixture = created.repository
    cleanup = created.cleanup
  })

  afterEach(async () => {
    await cleanup?.()
  })

  it('updates the catalog and open budget together', async () => {
    const period = FiscalMonth.of(2026, 12)
    const budget = OpenBudget.create(period, [], [], [Account.residual('other', 'Other')])
    const account = Account.capped('food', 'Food', Money.fromCents(25000))
    await fixture.budgets.initialize(budget)

    await fixture.accountBudget.create(account)
    await fixture.accountBudget.change(account.id, (current) => current.rename('Groceries').withLimit(Money.fromCents(30000)))
    const stored = await fixture.accounts.get(account.id)
    const currentBudget = await fixture.budgets.getCurrent()

    expect(stored?.name).toBe('Groceries')
    expect(stored?.allocation).toEqual({ kind: 'CAPPED', limit: Money.fromCents(30000) })
    expect(currentBudget?.accounts.find((item) => item.id === account.id)).toEqual(stored)
  })

  it('changes several accounts at once or none of them', async () => {
    const budget = OpenBudget.create(FiscalMonth.of(2026, 12), [], [], [
      Account.residual('other', 'Other'),
      Account.capped('food', 'Food', Money.fromCents(25000)),
      Account.capped('fuel', 'Fuel', Money.fromCents(10000)),
    ])
    await fixture.budgets.initialize(budget)

    await fixture.accountBudget.changeMany(new Map([
      ['food', (account: Account) => account.withLimit(Money.fromCents(30000))],
      ['fuel', (account: Account) => account.withLimit(Money.fromCents(12000))],
    ]))
    const changed = await fixture.budgets.getCurrent()
    const failing = fixture.accountBudget.changeMany(new Map([
      ['food', (account: Account) => account.withLimit(Money.fromCents(1))],
      ['other', (account: Account) => account.withLimit(Money.fromCents(1))],
    ]))

    await expect(failing).rejects.toThrow()
    expect(changed?.accounts.map((account) => account.allocation)).toEqual([
      { kind: 'RESIDUAL' },
      { kind: 'CAPPED', limit: Money.fromCents(30000) },
      { kind: 'CAPPED', limit: Money.fromCents(12000) },
    ])
    expect(await fixture.budgets.getCurrent()).toEqual(changed)
    expect((await fixture.accounts.get('food'))?.allocation).toEqual({ kind: 'CAPPED', limit: Money.fromCents(30000) })
  })

  it('does not modify closed snapshots when archiving and reactivating', async () => {
    const period = FiscalMonth.of(2026, 11)
    const account = Account.capped('food', 'Food', Money.fromCents(25000))
    const budget = OpenBudget.create(period, [], [], [Account.residual('other', 'Other'), account])
    await fixture.budgets.initialize(budget)
    const closed = budget.close([], new Date('2026-11-30T12:00:00Z')).budget
    await fixture.budgets.saveClosed(closed)
    await fixture.budgets.saveOpen(budget.openNextMonth(period.next()))

    await fixture.accountBudget.change(account.id, (current) => current.archive())
    const archived = await fixture.accounts.get(account.id)
    await fixture.accountBudget.change(account.id, (current) => current.reactivate())
    const reopened = await fixture.budgets.getCurrent()
    const historical = await fixture.budgets.getClosed(period)

    expect(archived?.status).toBe('ARCHIVED')
    expect(reopened?.accounts.find((item) => item.id === account.id)?.status).toBe('ACTIVE')
    expect(historical).toEqual(closed)
  })

  it('rejects duplicate identifiers without modifying either store', async () => {
    const budget = OpenBudget.create(FiscalMonth.of(2026, 12), [], [], [Account.residual('other', 'Other')])
    await fixture.budgets.initialize(budget)
    const duplicate = Account.capped('other', 'Food', Money.fromCents(10000))

    const createDuplicate = fixture.accountBudget.create(duplicate)

    await expect(createDuplicate).rejects.toThrow()
    expect(await fixture.accounts.get('other')).toEqual(budget.residualAccount)
    expect(await fixture.budgets.getCurrent()).toEqual(budget)
  })

  it('rejects archiving the residual without modifying either store', async () => {
    const budget = OpenBudget.create(FiscalMonth.of(2026, 12), [], [], [Account.residual('other', 'Other')])
    await fixture.budgets.initialize(budget)

    const archiveResidual = fixture.accountBudget.change('other', (account) => account.archive())

    await expect(archiveResidual).rejects.toThrow()
    expect(await fixture.accounts.get('other')).toEqual(budget.residualAccount)
    expect(await fixture.budgets.getCurrent()).toEqual(budget)
  })

  it('preserves the protected savings account and its allocation across months', async () => {
    const period = FiscalMonth.of(2026, 12)
    const savings = Account.savings('savings', 'Savings', Money.zero())
    await fixture.budgets.initialize(OpenBudget.create(period, [], [], [Account.residual('other'), savings]))
    await fixture.accountBudget.change('savings', (account) => account.rename('Emergency').withLimit(Money.fromCents(15000)))

    const archive = fixture.accountBudget.change('savings', (account) => account.archive())

    await expect(archive).rejects.toThrow()
    const current = await fixture.budgets.getCurrent()
    if (!current) throw new Error('Missing open budget')
    const saved = await fixture.accounts.get('savings')
    expect(saved?.isSavings).toBe(true)
    expect(saved?.name).toBe('Emergency')
    expect(current.openNextMonth(period.next()).accounts.find((account) => account.id === 'savings')).toEqual(saved)
  })

  it('rejects changes without an open budget', async () => {
    const account = Account.capped('food', 'Food', Money.fromCents(10000))

    const createAccount = fixture.accountBudget.create(account)

    await expect(createAccount).rejects.toThrow()
    expect(await fixture.accounts.list()).toEqual([])
  })
})
