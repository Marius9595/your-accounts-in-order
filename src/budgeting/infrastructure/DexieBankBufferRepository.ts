import { Money } from '../../shared/domain/Money'
import type { FinanceDb } from '../../shared/infrastructure/persistence/FinanceDb'
import type { BankBufferRepository } from '../domain/BankBufferRepository'

export class DexieBankBufferRepository implements BankBufferRepository {
  constructor(private readonly db: FinanceDb) {}

  async get(): Promise<Money> {
    const record = await this.db.settings.get('bankBuffer')
    if (!record) return Money.zero()
    if (!/^-?\d+$/.test(record.value)) throw new RangeError('Invalid bank buffer')
    return Money.fromCents(Number(record.value))
  }

  async save(buffer: Money): Promise<void> {
    await this.db.settings.put({ key: 'bankBuffer', value: String(buffer.cents) })
  }
}
