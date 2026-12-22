import { Money } from '../../shared/domain/Money'
import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { selectHistoricalMonths, type HistoryWindow } from './HistoricalMonths'

export type CalibrationWindow = HistoryWindow

export interface CalibrationAccount {
  id: string
  name: string
  allocated: Money
}

export interface CalibrationMonth {
  activeAccountIds: readonly string[]
  expenses: readonly { accountId: string; amount: Money }[]
}

export interface AccountCalibration extends CalibrationAccount {
  averageSpent: Money | null
  monthsObserved: number
}

export class AccountCalibrator {
  static recentMonths<T extends { period: FiscalMonth }>(
    current: FiscalMonth,
    closed: readonly T[],
    window: CalibrationWindow,
  ): T[] {
    return selectHistoricalMonths(current, closed, window)
  }

  static calculate(accounts: readonly CalibrationAccount[], months: readonly CalibrationMonth[]): AccountCalibration[] {
    return accounts.map((account) => {
      const observed = months.filter((month) => month.activeAccountIds.includes(account.id))
      if (observed.length === 0) return { ...account, averageSpent: null, monthsObserved: 0 }

      const total = observed.reduce((sum, month) => sum + month.expenses
        .filter((expense) => expense.accountId === account.id)
        .reduce((subtotal, expense) => subtotal + BigInt(expense.amount.cents), 0n), 0n)
      const divisor = BigInt(observed.length)
      const average = (total + divisor / 2n) / divisor
      return { ...account, averageSpent: Money.fromCents(Number(average)), monthsObserved: observed.length }
    })
  }
}
