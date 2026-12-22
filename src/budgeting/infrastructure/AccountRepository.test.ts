import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Money } from '../../shared/domain/Money'
import { repositoryImplementations } from '../../shared/infrastructure/persistence/repositoryTestAdapters'
import { Account } from '../domain/Account'
import type { AccountRepository } from '../domain/AccountRepository'
import { InMemoryAccountRepository } from './InMemoryAccountRepository'

const implementations = repositoryImplementations<AccountRepository>(
  () => new InMemoryAccountRepository(),
  async (db) => {
    const { DexieAccountRepository } = await import('./DexieAccountRepository')
    return new DexieAccountRepository(db)
  },
)

describe.each(implementations)('AccountRepository ($name)', ({ create }) => {
  let repository: AccountRepository
  let cleanup: () => Promise<void>

  beforeEach(async () => {
    const fixture = await create()
    repository = fixture.repository
    cleanup = fixture.cleanup
  })

  afterEach(async () => {
    await cleanup?.()
  })

  it('returns null and an empty catalog when there are no accounts', async () => {
    const id = 'missing'

    const account = await repository.get(id)
    const accounts = await repository.list()

    expect(account).toBeNull()
    expect(accounts).toEqual([])
  })

  it('stores capped and residual accounts and retrieves them by id', async () => {
    const food = Account.capped('food', 'Food', Money.fromEuros(300))
    const residual = Account.residual('residual', 'Other')

    await repository.save(food)
    await repository.save(residual)
    const stored = await repository.get(food.id)
    const accounts = await repository.list()

    expect(stored).toEqual(food)
    expect(accounts).toHaveLength(2)
    expect(accounts).toEqual(expect.arrayContaining([food, residual]))
  })

  it('preserves archive and reactivation changes', async () => {
    const account = Account.capped('food', 'Food', Money.fromEuros(300))
    await repository.save(account)

    await repository.save(account.archive())
    const archived = await repository.get(account.id)
    await repository.save(account.archive().reactivate())
    const reactivated = await repository.get(account.id)

    expect(archived?.status).toBe('ARCHIVED')
    expect(reactivated?.status).toBe('ACTIVE')
  })
})
