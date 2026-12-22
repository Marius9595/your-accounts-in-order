import { Money } from '../../shared/domain/Money'
import type { FiscalMonth } from '../../shared/domain/FiscalMonth'

export class Transaction {
  private constructor(
    readonly id: string,
    readonly amount: Money,
    readonly accountId: string,
    readonly period: FiscalMonth,
    readonly bookedAt: Date,
    readonly description: string,
  ) {}

  static create(
    id: string,
    amount: Money,
    accountId: string,
    period: FiscalMonth,
    bookedAt: Date,
    description: string,
  ): Transaction {
    if (!id.trim()) throw new RangeError('Transaction id is required')
    if (!accountId.trim()) throw new RangeError('Transaction account id is required')
    if (amount.isNegative() || amount.isZero()) throw new RangeError('Transaction amount must be positive')
    if (!Number.isFinite(bookedAt.getTime())) throw new RangeError('Invalid transaction date')
    if (bookedAt.getUTCFullYear() !== period.year || bookedAt.getUTCMonth() + 1 !== period.month) {
      throw new RangeError('Transaction date must be in its budget period')
    }
    return new Transaction(
      id,
      amount,
      accountId,
      period,
      new Date(bookedAt.getTime()),
      description.trim(),
    )
  }

  editAmount(amount: Money): Transaction {
    if (amount.isNegative() || amount.isZero()) throw new RangeError('Transaction amount must be positive')
    return Transaction.create(this.id, amount, this.accountId, this.period, this.bookedAt, this.description)
  }

  editAccount(accountId: string): Transaction {
    if (!accountId.trim()) throw new RangeError('Transaction account id is required')
    return Transaction.create(this.id, this.amount, accountId, this.period, this.bookedAt, this.description)
  }

  editDate(bookedAt: Date): Transaction {
    return Transaction.create(this.id, this.amount, this.accountId, this.period, bookedAt, this.description)
  }

  editDescription(description: string): Transaction {
    return Transaction.create(this.id, this.amount, this.accountId, this.period, this.bookedAt, description)
  }
}
