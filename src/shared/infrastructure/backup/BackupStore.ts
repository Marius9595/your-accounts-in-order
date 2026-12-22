import type { AccountRecord, BudgetRecord, SettingRecord, TransactionRecord } from '../persistence/records'

export interface BackupData {
  budgets: BudgetRecord[]
  accounts: AccountRecord[]
  transactions: TransactionRecord[]
  settings: SettingRecord[]
}

export interface BackupStore {
  read(): Promise<BackupData>
  replace(data: BackupData): Promise<void>
}
