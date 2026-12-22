import type { FinanceDb } from '../persistence/FinanceDb'
import type { BackupData, BackupStore } from './BackupStore'

export class DexieBackupStore implements BackupStore {
  constructor(private readonly db: FinanceDb) {}

  async read(): Promise<BackupData> {
    return this.db.transaction('r', this.db.budgets, this.db.accounts, this.db.transactions, this.db.settings, async () => ({
      budgets: await this.db.budgets.toArray(),
      accounts: await this.db.accounts.toArray(),
      transactions: await this.db.transactions.toArray(),
      settings: await this.db.settings.toArray(),
    }))
  }

  async replace(data: BackupData): Promise<void> {
    await this.db.transaction('rw', this.db.budgets, this.db.accounts, this.db.transactions, this.db.settings, async () => {
      await this.db.budgets.clear()
      await this.db.accounts.clear()
      await this.db.transactions.clear()
      await this.db.settings.clear()
      await this.db.budgets.bulkAdd(data.budgets)
      await this.db.accounts.bulkAdd(data.accounts)
      await this.db.transactions.bulkAdd(data.transactions)
      await this.db.settings.bulkAdd(data.settings)
    })
  }
}
