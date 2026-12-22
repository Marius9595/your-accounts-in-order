import { Money } from '../../shared/domain/Money'

export type PaymentSchedule =
  | { kind: 'RECURRING' }
  | { kind: 'INSTALLMENT'; remainingPayments: number }

export type SettlementStatus = 'PENDING' | 'PAID'
export type TermHorizon = 'FIXED' | 'SHORT_TERM' | 'MEDIUM_TERM' | 'LONG_TERM'

export class FixedObligation {
  private constructor(
    readonly id: string,
    readonly name: string,
    readonly monthlyAmount: Money,
    readonly schedule: PaymentSchedule,
    readonly settlementStatus: SettlementStatus,
  ) {}

  static recurring(id: string, name: string, monthlyAmount: Money, status: SettlementStatus = 'PENDING'): FixedObligation {
    if (!id.trim()) throw new RangeError('Obligation id is required')
    if (!name.trim()) throw new RangeError('Obligation name is required')
    if (monthlyAmount.isNegative()) throw new RangeError('Obligation amount must not be negative')

    return new FixedObligation(id, name, monthlyAmount, { kind: 'RECURRING' }, status)
  }

  static installment(
    id: string,
    name: string,
    monthlyAmount: Money,
    remainingPayments: number,
    status: SettlementStatus = 'PENDING',
  ): FixedObligation {
    if (!id.trim()) throw new RangeError('Obligation id is required')
    if (!name.trim()) throw new RangeError('Obligation name is required')
    if (monthlyAmount.isNegative()) throw new RangeError('Obligation amount must not be negative')
    if (!Number.isSafeInteger(remainingPayments) || remainingPayments < 1) {
      throw new RangeError('Remaining payments must be at least 1')
    }
    if (BigInt(monthlyAmount.cents) * BigInt(remainingPayments) > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new RangeError('Remaining liability exceeds the supported money range')
    }
    return new FixedObligation(id, name, monthlyAmount, { kind: 'INSTALLMENT', remainingPayments }, status)
  }

  get isPaid(): boolean {
    return this.settlementStatus === 'PAID'
  }

  horizon(): TermHorizon {
    if (this.schedule.kind === 'RECURRING') return 'FIXED'
    if (this.schedule.remainingPayments <= 6) return 'SHORT_TERM'
    if (this.schedule.remainingPayments <= 24) return 'MEDIUM_TERM'
    return 'LONG_TERM'
  }

  remainingLiability(): Money {
    if (this.schedule.kind === 'RECURRING') return this.monthlyAmount
    return this.monthlyAmount.multiply(this.schedule.remainingPayments)
  }

  toggleSettlement(): FixedObligation {
    return new FixedObligation(
      this.id,
      this.name,
      this.monthlyAmount,
      this.schedule,
      this.isPaid ? 'PENDING' : 'PAID',
    )
  }

  setSettlement(status: SettlementStatus): FixedObligation {
    return new FixedObligation(this.id, this.name, this.monthlyAmount, this.schedule, status)
  }

  resetForNewMonth(): FixedObligation | null {
    if (this.schedule.kind === 'RECURRING') {
      return this.setSettlement('PENDING')
    }
    const remainingPayments = this.schedule.remainingPayments - 1
    if (remainingPayments <= 0) return null
    return FixedObligation.installment(this.id, this.name, this.monthlyAmount, remainingPayments)
  }

  rollover(): FixedObligation | null {
    return this.resetForNewMonth()
  }
}
