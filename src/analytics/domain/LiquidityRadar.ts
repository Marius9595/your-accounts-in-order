import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'

export interface ScheduledRelease {
  id: string
  name: string
  monthlyAmount: Money
  remainingPayments: number
}

export interface LiquidityEvent {
  period: FiscalMonth
  released: Money
  accumulated: Money
  projectedDisposable: Money
  obligations: readonly { id: string; name: string; monthlyAmount: Money }[]
}

export class LiquidityRadar {
  static project(current: FiscalMonth, currentDisposable: Money, installments: readonly ScheduledRelease[]): LiquidityEvent[] {
    if (!Number.isSafeInteger(current.year)) throw new RangeError('Unsupported fiscal year')
    const groups = new Map<number, ScheduledRelease[]>()
    for (const installment of installments) {
      if (!Number.isSafeInteger(installment.remainingPayments) || installment.remainingPayments < 1) {
        throw new RangeError('Invalid remaining payments')
      }
      if (installment.monthlyAmount.isNegative()) throw new RangeError('Invalid monthly amount')
      const group = groups.get(installment.remainingPayments) ?? []
      group.push(installment)
      groups.set(installment.remainingPayments, group)
    }

    let accumulated = Money.zero()
    return [...groups.entries()].sort(([left], [right]) => left - right).map(([remaining, obligations]) => {
      const monthIndex = BigInt(current.month - 1) + BigInt(remaining)
      const year = BigInt(current.year) + monthIndex / 12n
      if (year > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError('Projected fiscal year exceeds the supported range')
      const period = FiscalMonth.of(Number(year), Number(monthIndex % 12n) + 1)
      const released = obligations.reduce((total, obligation) => total.add(obligation.monthlyAmount), Money.zero())
      accumulated = accumulated.add(released)
      return {
        period,
        released,
        accumulated,
        projectedDisposable: currentDisposable.add(accumulated),
        obligations: obligations.map(({ id, name, monthlyAmount }) => ({ id, name, monthlyAmount })),
      }
    })
  }
}
