import type { Clock } from '../../shared/domain/Clock'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { IdGenerator } from '../../shared/domain/IdGenerator'
import { Account } from '../domain/Account'
import type { BudgetRepository } from '../domain/BudgetRepository'
import { OpenBudget } from '../domain/OpenBudget'

export class InitializeBudget {
  constructor(
    private readonly budgets: BudgetRepository,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  async execute(residualName: string): Promise<void> {
    const today = this.clock.now()
    const period = FiscalMonth.of(today.getFullYear(), today.getMonth() + 1)
    const residual = Account.residual(this.ids.generate(), residualName)
    const budget = OpenBudget.create(period, [], [], [residual])
    await this.budgets.initialize(budget)
  }
}
