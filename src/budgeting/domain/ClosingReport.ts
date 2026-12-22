import { Money } from '../../shared/domain/Money'
import type { FixedObligation } from './FixedObligation'

export class ClosingReport {
  private constructor(
    readonly surplus: Money,
    readonly finishedObligations: readonly FixedObligation[],
    readonly monthlyLiquidityReleased: Money,
  ) {}

  static create(surplus: Money, finishedObligations: readonly FixedObligation[], monthlyLiquidityReleased: Money): ClosingReport {
    return new ClosingReport(surplus, Object.freeze([...finishedObligations]), monthlyLiquidityReleased)
  }
}
