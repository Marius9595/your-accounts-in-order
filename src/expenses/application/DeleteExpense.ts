import type { ExpenseRepository } from '../domain/ExpenseRepository'

export class DeleteExpense {
  constructor(private readonly expenses: ExpenseRepository) {}

  async execute(id: string): Promise<void> {
    const transaction = await this.expenses.get(id)
    if (!transaction) throw new RangeError(`Unknown transaction: ${id}`)
    await this.expenses.delete(id)
  }
}
