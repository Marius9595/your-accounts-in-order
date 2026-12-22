import type { Money } from '../../shared/domain/Money'
import type { ExpenseEntryRepository } from '../domain/ExpenseEntryRepository'
import type { Transaction } from '../domain/Transaction'

export class UpdateExpense {
  constructor(private readonly expenses: ExpenseEntryRepository) {}

  async execute(
    id: string,
    changes: { amount?: Money; accountId?: string; bookedAt?: Date; description?: string },
  ): Promise<Transaction> {
    return this.expenses.change(id, (transaction) => {
      let updated = transaction
      if (changes.amount !== undefined) updated = updated.editAmount(changes.amount)
      if (changes.accountId !== undefined) updated = updated.editAccount(changes.accountId)
      if (changes.bookedAt !== undefined) updated = updated.editDate(changes.bookedAt)
      if (changes.description !== undefined) updated = updated.editDescription(changes.description)
      return updated
    })
  }
}
