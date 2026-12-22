import type { Clock } from '../../shared/domain/Clock'
import type { IdGenerator } from '../../shared/domain/IdGenerator'
import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import type { ExpenseRepository } from '../domain/ExpenseRepository'
import { Transaction } from '../domain/Transaction'

export class RegisterExpense {
  constructor(
    private readonly expenses: ExpenseRepository,
    private readonly clock: Clock,
    private readonly idGenerator: IdGenerator,
  ) {}

  async execute(
    amount: Money,
    accountId: string,
    period: FiscalMonth,
    description: string,
    bookedAt: Date = this.clock.now(),
  ): Promise<Transaction> {
    const transaction = Transaction.create(
      this.idGenerator.generate(),
      amount,
      accountId,
      period,
      bookedAt,
      description,
    )
    await this.expenses.save(transaction)
    return transaction
  }
}
