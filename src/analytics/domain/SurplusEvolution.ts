import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { Money } from '../../shared/domain/Money'

export interface SurplusMonth {
  period: FiscalMonth
  income: Money
  surplus: Money
}

export interface SavingsMonth extends SurplusMonth {
  savingsRate: number | null
}

export class SurplusEvolution {
  static calculate(months: readonly SurplusMonth[]): SavingsMonth[] {
    const seen = new Set<string>()
    return [...months].sort((left, right) => left.period.compareTo(right.period)).map((month) => {
      const key = `${month.period.year}-${month.period.month}`
      if (seen.has(key)) throw new Error('Duplicate closed budget period')
      if (month.income.isNegative()) throw new RangeError('Income cannot be negative')
      seen.add(key)
      return {
        ...month,
        savingsRate: month.income.isZero() ? null : month.surplus.cents / month.income.cents * 100,
      }
    })
  }
}
