import type { FinanceDb } from '../../shared/infrastructure/persistence/FinanceDb'
import { AccountOrder } from '../domain/AccountOrder'
import type { AccountOrderRepository } from '../domain/AccountOrderRepository'

export function parseAccountOrder(value: string): AccountOrder {
  const ids: unknown = JSON.parse(value)
  if (!Array.isArray(ids) || !ids.every((id): id is string => typeof id === 'string')) throw new RangeError('Invalid account order')
  return AccountOrder.of(ids)
}

export class DexieAccountOrderRepository implements AccountOrderRepository {
  constructor(private readonly db: FinanceDb) {}

  async get(): Promise<AccountOrder> {
    const record = await this.db.settings.get('accountOrder')
    return record ? parseAccountOrder(record.value) : AccountOrder.none()
  }

  async save(order: AccountOrder): Promise<void> {
    await this.db.settings.put({ key: 'accountOrder', value: JSON.stringify(order.ids) })
  }
}
