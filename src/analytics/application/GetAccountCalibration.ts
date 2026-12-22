import type { BudgetRepository } from '../../budgeting/domain/BudgetRepository'
import type { ExpenseRepository } from '../../expenses/domain/ExpenseRepository'
import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { AccountCalibrator, type AccountCalibration, type CalibrationWindow } from '../domain/AccountCalibrator'

export interface Calibration {
  period: FiscalMonth
  window: CalibrationWindow
  accounts: readonly AccountCalibration[]
}

export class GetAccountCalibration {
  constructor(
    private readonly budgets: BudgetRepository,
    private readonly expenses: ExpenseRepository,
  ) {}

  async execute(window: CalibrationWindow): Promise<Calibration | null> {
    const [current, closed] = await Promise.all([this.budgets.getCurrent(), this.budgets.listClosed()])
    if (!current) {
      if (closed.length > 0) throw new Error('Closed budgets exist without an open budget')
      return null
    }

    const selected = AccountCalibrator.recentMonths(current.period, closed, window)
    const months = await Promise.all(selected.map(async (budget) => ({
      activeAccountIds: budget.accounts.filter((account) => account.status === 'ACTIVE').map((account) => account.id),
      expenses: await this.expenses.listByPeriod(budget.period),
    })))
    const accounts = current.accounts
      .filter((account) => account.status === 'ACTIVE')
      .map((account) => ({
        id: account.id,
        name: account.name,
        allocated: current.accountBreakdown(account.id, []).allocated,
      }))

    return { period: current.period, window, accounts: AccountCalibrator.calculate(accounts, months) }
  }
}
