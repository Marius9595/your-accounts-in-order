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
    return new Transaction(
      id,
      amount,
      accountId,
      period,
      new Date(bookedAt.getTime()),
      description.trim(),
    )
  }
}
