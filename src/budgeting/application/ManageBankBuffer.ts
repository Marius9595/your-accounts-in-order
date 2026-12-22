import { Money } from '../../shared/domain/Money'
import type { BankBufferRepository } from '../domain/BankBufferRepository'

export class ManageBankBuffer {
  constructor(private readonly repository: BankBufferRepository) {}

  current(): Promise<Money> {
    return this.repository.get()
  }

  async change(amount: string): Promise<Money> {
    const buffer = Money.fromDecimal(amount)
    await this.repository.save(buffer)
    return buffer
  }
}
