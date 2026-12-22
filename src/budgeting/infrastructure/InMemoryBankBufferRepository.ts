import { Money } from '../../shared/domain/Money'
import type { BankBufferRepository } from '../domain/BankBufferRepository'

export class InMemoryBankBufferRepository implements BankBufferRepository {
  private buffer = Money.zero()

  async get(): Promise<Money> {
    return this.buffer
  }

  async save(buffer: Money): Promise<void> {
    this.buffer = buffer
  }
}
