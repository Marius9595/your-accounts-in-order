import type { AccountOrder } from './AccountOrder'

export interface AccountOrderRepository {
  get(): Promise<AccountOrder>
  save(order: AccountOrder): Promise<void>
}
