import type { Money } from '../../shared/domain/Money'

export interface BankBufferRepository {
  get(): Promise<Money>
  save(buffer: Money): Promise<void>
}
