import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { Money } from '../../shared/domain/Money'
import type { BudgetRepository } from '../domain/BudgetRepository'
import { FixedObligation, type PaymentSchedule, type SettlementStatus } from '../domain/FixedObligation'
import { OpenBudget } from '../domain/OpenBudget'

export class ManageObligations {
  constructor(private readonly budgets: BudgetRepository) {}

  async addRecurring(period: FiscalMonth, id: string, name: string, amount: Money): Promise<OpenBudget> {
    return this.add(period, FixedObligation.recurring(id, name, amount))
  }

  async addInstallment(
    period: FiscalMonth,
    id: string,
    name: string,
    amount: Money,
    remainingPayments: number,
  ): Promise<OpenBudget> {
    return this.add(period, FixedObligation.installment(id, name, amount, remainingPayments))
  }

  edit(period: FiscalMonth, id: string, name: string, amount: Money, schedule: PaymentSchedule): Promise<OpenBudget> {
    return this.change(period, id, (current) => schedule.kind === 'RECURRING'
      ? FixedObligation.recurring(id, name, amount, current.settlementStatus)
      : FixedObligation.installment(id, name, amount, schedule.remainingPayments, current.settlementStatus))
  }

  setSettlement(period: FiscalMonth, id: string, status: SettlementStatus): Promise<OpenBudget> {
    return this.change(period, id, (obligation) => obligation.setSettlement(status))
  }

  toggleSettlement(period: FiscalMonth, id: string): Promise<OpenBudget> {
    return this.change(period, id, (obligation) => obligation.toggleSettlement())
  }

  remove(period: FiscalMonth, id: string): Promise<OpenBudget> {
    return this.change(period, id, () => null)
  }

  private add(period: FiscalMonth, obligation: FixedObligation): Promise<OpenBudget> {
    return this.budgets.changeOpen(period, (budget) => {
      if (budget.obligations.some((current) => current.id === obligation.id)) {
        throw new RangeError('Duplicate obligation identifier')
      }
      return this.withObligations(budget, [...budget.obligations, obligation])
    })
  }

  private change(
    period: FiscalMonth,
    id: string,
    update: (obligation: FixedObligation) => FixedObligation | null,
  ): Promise<OpenBudget> {
    return this.budgets.changeOpen(period, (budget) => {
      const current = budget.obligations.find((obligation) => obligation.id === id)
      if (!current) throw new RangeError(`Unknown obligation: ${id}`)
      const updated = update(current)
      const obligations = budget.obligations.flatMap((obligation) =>
        obligation.id === id ? (updated ? [updated] : []) : [obligation],
      )
      return this.withObligations(budget, obligations)
    })
  }

  private withObligations(budget: OpenBudget, obligations: readonly FixedObligation[]): OpenBudget {
    return OpenBudget.create(budget.period, budget.incomes, obligations, budget.accounts)
  }
}
