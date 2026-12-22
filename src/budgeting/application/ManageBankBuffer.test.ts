import { describe, expect, it } from 'vitest'
import { Money } from '../../shared/domain/Money'
import { InMemoryBankBufferRepository } from '../infrastructure/InMemoryBankBufferRepository'
import { ManageBankBuffer } from './ManageBankBuffer'

describe('ManageBankBuffer', () => {
  it('saves an exact amount and rejects invalid input without changing the saved buffer', async () => {
    const repository = new InMemoryBankBufferRepository()
    const buffer = new ManageBankBuffer(repository)
    await buffer.change('125,45')

    const invalid = buffer.change('12,345')
    const tooLarge = buffer.change('90071992547409.92')

    await expect(invalid).rejects.toThrow(RangeError)
    await expect(tooLarge).rejects.toThrow(RangeError)
    expect(await repository.get()).toEqual(Money.fromCents(12545))
  })
})
