import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { Money } from '../../shared/domain/Money'
import type { BudgetRepository } from '../domain/BudgetRepository'
import { FixedObligation, type SettlementStatus } from '../domain/FixedObligation'
import { OpenBudget } from '../domain/OpenBudget'

export class ManageObligations {
  constructor(private readonly budgets: BudgetRepository) {}

  async addRecurring(period: FiscalMonth, id: string, name: string, amount: Money): Promise<OpenBudget> {
    const budget = await this.requireOpen(period)
    const obligation = FixedObligation.recurring(id, name, amount)
    return this.saveWith(budget, [...budget.obligations, obligation])
  }

  async addInstallment(
    period: FiscalMonth,
    id: string,
    name: string,
    amount: Money,
    remainingPayments: number,
  ): Promise<OpenBudget> {
    const budget = await this.requireOpen(period)
    const obligation = FixedObligation.installment(id, name, amount, remainingPayments)
    return this.saveWith(budget, [...budget.obligations, obligation])
  }

  async setSettlement(period: FiscalMonth, id: string, status: SettlementStatus): Promise<OpenBudget> {
    const budget = await this.requireOpen(period)
    const obligation = budget.obligations.find((candidate) => candidate.id === id)
    if (!obligation) throw new RangeError(`Unknown obligation: ${id}`)
    const obligations = budget.obligations.map((candidate) =>
      candidate.id === id ? candidate.setSettlement(status) : candidate,
    )
    return this.saveWith(budget, obligations)
  }

  async toggleSettlement(period: FiscalMonth, id: string): Promise<OpenBudget> {
    const budget = await this.requireOpen(period)
    const obligation = budget.obligations.find((candidate) => candidate.id === id)
    if (!obligation) throw new RangeError(`Unknown obligation: ${id}`)
    const obligations = budget.obligations.map((candidate) =>
      candidate.id === id ? candidate.toggleSettlement() : candidate,
    )
    return this.saveWith(budget, obligations)
  }

  private async saveWith(budget: OpenBudget, obligations: readonly FixedObligation[]): Promise<OpenBudget> {
    const updated = OpenBudget.create(budget.period, budget.incomes, obligations, budget.accounts)
    await this.budgets.saveOpen(updated)
    return updated
  }

  private async requireOpen(period: FiscalMonth): Promise<OpenBudget> {
    const budget = await this.budgets.getOpen(period)
    if (!budget) throw new RangeError(`No open budget for ${period.toKey()}`)
    return budget
  }
}
