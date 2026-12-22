import type { BudgetRepository } from '../../budgeting/domain/BudgetRepository'
import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { Money } from '../../shared/domain/Money'
import { LiquidityRadar, type LiquidityEvent } from '../domain/LiquidityRadar'

export interface LiquidityProjection {
  period: FiscalMonth
  currentDisposable: Money
  events: readonly LiquidityEvent[]
}

export class GetLiquidityRadar {
  constructor(private readonly budgets: BudgetRepository) {}

  async execute(): Promise<LiquidityProjection | null> {
    const budget = await this.budgets.getCurrent()
    if (!budget) return null

    const currentDisposable = budget.disposableIncome()
    const installments = budget.obligations.flatMap((obligation) => obligation.schedule.kind === 'INSTALLMENT'
      ? [{
          id: obligation.id,
          name: obligation.name,
          monthlyAmount: obligation.monthlyAmount,
          remainingPayments: obligation.schedule.remainingPayments,
        }]
      : [])
    return {
      period: budget.period,
      currentDisposable,
      events: LiquidityRadar.project(budget.period, currentDisposable, installments),
    }
  }
}
