import type { Money } from '../../shared/domain/Money'
import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { BudgetRepository } from '../domain/BudgetRepository'
import { Income } from '../domain/Income'
import { OpenBudget } from '../domain/OpenBudget'

export class ManageIncomes {
  constructor(private readonly budgets: BudgetRepository) {}

  async add(period: FiscalMonth, id: string, name: string, amount: Money): Promise<OpenBudget> {
    const budget = await this.requireOpen(period)
    const income = Income.create(id, name, amount)
    const updated = OpenBudget.create(
      budget.period,
      [...budget.incomes, income],
      budget.obligations,
      budget.accounts,
    )
    await this.budgets.saveOpen(updated)
    return updated
  }

  private async requireOpen(period: FiscalMonth) {
    const budget = await this.budgets.getOpen(period)
    if (!budget) throw new RangeError(`No open budget for ${period.toKey()}`)
    return budget
  }
}
