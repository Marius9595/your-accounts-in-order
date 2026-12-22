import type { Money } from '../../shared/domain/Money'
import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { BudgetRepository } from '../domain/BudgetRepository'
import { Income } from '../domain/Income'
import { OpenBudget } from '../domain/OpenBudget'

export class ManageIncomes {
  constructor(private readonly budgets: BudgetRepository) {}

  add(period: FiscalMonth, id: string, name: string, amount: Money): Promise<OpenBudget> {
    const income = Income.create(id, name, amount)
    return this.budgets.changeOpen(period, (budget) => {
      if (budget.incomes.some((current) => current.id === id)) throw new RangeError('Duplicate income identifier')
      return this.withIncomes(budget, [...budget.incomes, income])
    })
  }

  edit(period: FiscalMonth, id: string, name: string, amount: Money): Promise<OpenBudget> {
    const income = Income.create(id, name, amount)
    return this.budgets.changeOpen(period, (budget) => {
      if (!budget.incomes.some((current) => current.id === id)) throw new RangeError(`Unknown income: ${id}`)
      return this.withIncomes(budget, budget.incomes.map((current) => current.id === id ? income : current))
    })
  }

  remove(period: FiscalMonth, id: string): Promise<OpenBudget> {
    return this.budgets.changeOpen(period, (budget) => {
      if (!budget.incomes.some((current) => current.id === id)) throw new RangeError(`Unknown income: ${id}`)
      return this.withIncomes(budget, budget.incomes.filter((current) => current.id !== id))
    })
  }

  private withIncomes(budget: OpenBudget, incomes: readonly Income[]): OpenBudget {
    return OpenBudget.create(budget.period, incomes, budget.obligations, budget.accounts)
  }
}
