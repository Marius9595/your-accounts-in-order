import type { Money } from '../../shared/domain/Money'
import type { ExpenseRepository } from '../domain/ExpenseRepository'
import type { Transaction } from '../domain/Transaction'

export class UpdateExpense {
  constructor(private readonly expenses: ExpenseRepository) {}

  async execute(
    id: string,
    changes: { amount?: Money; accountId?: string; bookedAt?: Date; description?: string },
  ): Promise<Transaction> {
    const transaction = await this.expenses.get(id)
    if (!transaction) throw new RangeError(`Unknown transaction: ${id}`)

    let updated = transaction
    if (changes.amount) updated = updated.editAmount(changes.amount)
    if (changes.accountId) updated = updated.editAccount(changes.accountId)
    if (changes.bookedAt) updated = updated.editDate(changes.bookedAt)
    if (changes.description !== undefined) updated = updated.editDescription(changes.description)

    await this.expenses.save(updated)
    return updated
  }
}
