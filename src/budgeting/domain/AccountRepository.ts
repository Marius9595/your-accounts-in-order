import type { Account } from './Account'

export interface AccountRepository {
  list(): Promise<Account[]>
  get(id: string): Promise<Account | null>
  save(account: Account): Promise<void>
}
