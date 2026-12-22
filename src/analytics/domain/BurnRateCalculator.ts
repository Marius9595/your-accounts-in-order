import { Money } from '../../shared/domain/Money'

export interface SpendingMonth {
  initialBudget: Money
  expenses: readonly { day: number; amount: Money }[]
}

export type CurrentBurnRate =
  | { status: 'available'; spent: Money; initialBudget: Money; percentage: number }
  | { status: 'nonPositiveBudget'; spent: Money; initialBudget: Money }

export interface HistoricalBurnRate {
  averagePercentage: number | null
  monthsObserved: number
  monthsExcluded: number
}

export class BurnRateCalculator {
  static calculate(day: number, current: SpendingMonth, history: readonly SpendingMonth[]): {
    current: CurrentBurnRate
    historical: HistoricalBurnRate
  } {
    if (!Number.isInteger(day) || day < 1 || day > 31) throw new RangeError('Invalid calendar day')
    const currentRate = this.monthRate(day, current)
    const rates = history.map((month) => this.monthRate(day, month))
    const valid = rates.filter((rate) => rate.status === 'available')
    const averagePercentage = valid.length === 0
      ? null
      : valid.reduce((total, rate) => total + rate.percentage, 0) / valid.length
    return {
      current: currentRate,
      historical: { averagePercentage, monthsObserved: valid.length, monthsExcluded: rates.length - valid.length },
    }
  }

  private static monthRate(day: number, month: SpendingMonth): CurrentBurnRate {
    const spent = month.expenses.filter((expense) => expense.day <= day)
      .reduce((total, expense) => total.add(expense.amount), Money.zero())
    if (month.initialBudget.isNegative() || month.initialBudget.isZero()) {
      return { status: 'nonPositiveBudget', spent, initialBudget: month.initialBudget }
    }
    return {
      status: 'available',
      spent,
      initialBudget: month.initialBudget,
      percentage: spent.cents / month.initialBudget.cents * 100,
    }
  }
}
