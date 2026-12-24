import { AccountOrder } from '../domain/AccountOrder'
import type { AccountOrderRepository } from '../domain/AccountOrderRepository'

export class ReorderAccounts {
  constructor(private readonly orders: AccountOrderRepository) {}

  async execute(ids: readonly string[]): Promise<void> {
    await this.orders.save(AccountOrder.of(ids))
  }
}
