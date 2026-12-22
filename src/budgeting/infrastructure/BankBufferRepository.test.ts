import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Money } from '../../shared/domain/Money'
import { repositoryImplementations } from '../../shared/infrastructure/persistence/repositoryTestAdapters'
import type { BankBufferRepository } from '../domain/BankBufferRepository'
import { InMemoryBankBufferRepository } from './InMemoryBankBufferRepository'

const implementations = repositoryImplementations<BankBufferRepository>(
  () => new InMemoryBankBufferRepository(),
  async (db) => {
    const { DexieBankBufferRepository } = await import('./DexieBankBufferRepository')
    return new DexieBankBufferRepository(db)
  },
)

describe.each(implementations)('BankBufferRepository ($name)', ({ create }) => {
  let repository: BankBufferRepository
  let cleanup: () => Promise<void>

  beforeEach(async () => {
    const fixture = await create()
    repository = fixture.repository
    cleanup = fixture.cleanup
  })

  afterEach(async () => {
    await cleanup?.()
  })

  it('defaults to zero before a buffer is configured', async () => {
    const expected = Money.zero()

    const buffer = await repository.get()

    expect(buffer).toEqual(expected)
  })

  it('preserves the latest amount in cents', async () => {
    const buffer = Money.fromCents(25045)

    await repository.save(buffer)
    const stored = await repository.get()

    expect(stored).toEqual(buffer)
  })
})
