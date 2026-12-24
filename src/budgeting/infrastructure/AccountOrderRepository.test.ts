import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { repositoryImplementations } from '../../shared/infrastructure/persistence/repositoryTestAdapters'
import { AccountOrder } from '../domain/AccountOrder'
import type { AccountOrderRepository } from '../domain/AccountOrderRepository'
import { InMemoryAccountOrderRepository } from './InMemoryAccountOrderRepository'

const implementations = repositoryImplementations<AccountOrderRepository>(
  () => new InMemoryAccountOrderRepository(),
  async (db) => {
    const { DexieAccountOrderRepository } = await import('./DexieAccountOrderRepository')
    return new DexieAccountOrderRepository(db)
  },
)

describe.each(implementations)('AccountOrderRepository ($name)', ({ create }) => {
  let repository: AccountOrderRepository
  let cleanup: () => Promise<void>

  beforeEach(async () => {
    const fixture = await create()
    repository = fixture.repository
    cleanup = fixture.cleanup
  })

  afterEach(async () => {
    await cleanup?.()
  })

  it('has no chosen order until one is saved', async () => {
    const order = await repository.get()

    expect(order.ids).toEqual([])
  })

  it('preserves the latest chosen order', async () => {
    await repository.save(AccountOrder.of(['food', 'fuel']))
    await repository.save(AccountOrder.of(['fuel', 'food']))

    const order = await repository.get()

    expect(order.ids).toEqual(['fuel', 'food'])
  })
})
