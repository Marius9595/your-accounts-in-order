import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { BudgetRepository } from '../domain/BudgetRepository'
import type { OpenBudget } from '../domain/OpenBudget'

export class GetCurrentBudget {
  constructor(private readonly budgets: BudgetRepository) {}

  current(): Promise<OpenBudget | null> {
    return this.budgets.getCurrent()
  }

  execute(period: FiscalMonth): Promise<OpenBudget | null> {
    return this.budgets.getOpen(period)
  }
}
