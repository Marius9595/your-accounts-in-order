import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import type { TransactionRecord } from '../../shared/infrastructure/persistence/records'
import { Transaction } from '../domain/Transaction'

export function transactionToRecord(transaction: Transaction): TransactionRecord {
  return {
    id: transaction.id,
    amountCents: transaction.amount.cents,
    accountId: transaction.accountId,
    periodKey: transaction.period.toKey(),
    bookedAtIso: transaction.bookedAt.toISOString(),
    description: transaction.description,
  }
}

export function transactionFromRecord(record: TransactionRecord): Transaction {
  return Transaction.create(
    record.id,
    Money.fromCents(record.amountCents),
    record.accountId,
    FiscalMonth.fromKey(record.periodKey),
    new Date(record.bookedAtIso),
    record.description,
  )
}
