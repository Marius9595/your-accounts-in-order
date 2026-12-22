import { Money } from '../../shared/domain/Money'
import type { FiscalMonth } from '../../shared/domain/FiscalMonth'

export type CalibrationWindow = 3 | 6 | 12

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
    if (window !== 3 && window !== 6 && window !== 12) throw new RangeError('Invalid calibration window')
    const seen = new Set<string>()
    return closed.filter((month) => {
      if (month.period.compareTo(current) >= 0) throw new Error('Inconsistent budget periods')
      const key = `${month.period.year}-${month.period.month}`
      if (seen.has(key)) throw new Error('Duplicate closed budget period')
      seen.add(key)
      const elapsed = (current.year - month.period.year) * 12 + current.month - month.period.month
      return elapsed <= window
    })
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
