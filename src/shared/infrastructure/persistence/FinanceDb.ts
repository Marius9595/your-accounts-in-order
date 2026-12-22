import Dexie, { type EntityTable } from 'dexie'
import type { AccountRecord, BudgetRecord, SettingRecord, TransactionRecord } from './records'

export class FinanceDb extends Dexie {
  budgets!: EntityTable<BudgetRecord, 'periodKey'>
  accounts!: EntityTable<AccountRecord, 'id'>
  transactions!: EntityTable<TransactionRecord, 'id'>
  settings!: EntityTable<SettingRecord, 'key'>

  constructor(databaseName = 'your-accounts-in-order') {
    super(databaseName)
    this.version(1).stores({
      budgets: 'periodKey, state',
      accounts: 'id, status',
      transactions: 'id, periodKey, accountId, bookedAtIso, [periodKey+accountId]',
      settings: 'key',
    })
  }
}

export const financeDb = new FinanceDb()
