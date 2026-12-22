import type { Clock } from '../../shared/domain/Clock'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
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

  async execute(residualName: string, savingsName: string): Promise<void> {
    const today = this.clock.now()
    const period = FiscalMonth.of(today.getFullYear(), today.getMonth() + 1)
    const residual = Account.residual(this.ids.generate(), residualName)
    const savings = Account.savings(this.ids.generate(), savingsName, Money.zero())
    const budget = OpenBudget.create(period, [], [], [residual, savings])
    await this.budgets.initialize(budget)
  }
}
