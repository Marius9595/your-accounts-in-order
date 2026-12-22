import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import type { Account } from './Account'
import type { FixedObligation } from './FixedObligation'
import type { Income } from './Income'

export class ClosedBudget {
  private constructor(
    readonly period: FiscalMonth,
    readonly incomes: readonly Income[],
    readonly obligations: readonly FixedObligation[],
    readonly accounts: readonly Account[],
    readonly surplus: Money,
    readonly closedAt: Date,
  ) {}

  static create(
    period: FiscalMonth,
    incomes: readonly Income[],
    obligations: readonly FixedObligation[],
    accounts: readonly Account[],
    surplus: Money,
    closedAt: Date,
  ): ClosedBudget {
    return new ClosedBudget(
      period,
      Object.freeze([...incomes]),
      Object.freeze([...obligations]),
      Object.freeze([...accounts]),
      surplus,
      new Date(closedAt.getTime()),
    )
  }
}
