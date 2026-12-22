import type { ExpenseEntryRepository } from '../domain/ExpenseEntryRepository'

export class DeleteExpense {
  constructor(private readonly expenses: ExpenseEntryRepository) {}

  async execute(id: string): Promise<void> {
    await this.expenses.remove(id)
  }
}
