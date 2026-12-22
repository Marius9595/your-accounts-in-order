import type { BudgetRepository } from '../../budgeting/domain/BudgetRepository'
import { OpenBudget } from '../../budgeting/domain/OpenBudget'
import { SurplusEvolution, type SavingsMonth } from '../domain/SurplusEvolution'

export class GetSavingsEvolution {
  constructor(private readonly budgets: BudgetRepository) {}

  async execute(): Promise<SavingsMonth[] | null> {
    const [current, closed] = await Promise.all([this.budgets.getCurrent(), this.budgets.listClosed()])
    if (!current) {
      if (closed.length > 0) throw new Error('Closed budgets exist without an open budget')
      return null
    }
    const months = closed.map((budget) => {
      if (budget.period.compareTo(current.period) >= 0) throw new Error('Inconsistent budget periods')
      return {
        period: budget.period,
        income: OpenBudget.create(budget.period, budget.incomes, budget.obligations, budget.accounts).totalIncome(),
        surplus: budget.surplus,
      }
    })
    return SurplusEvolution.calculate(months)
  }
}
