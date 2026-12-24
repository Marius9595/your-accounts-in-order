import { AccountOrder } from '../domain/AccountOrder'
import type { AccountOrderRepository } from '../domain/AccountOrderRepository'

export class InMemoryAccountOrderRepository implements AccountOrderRepository {
  private order = AccountOrder.none()

  async get(): Promise<AccountOrder> {
    return this.order
  }

  async save(order: AccountOrder): Promise<void> {
    this.order = order
  }
}
