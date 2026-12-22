import { Money } from '../../shared/domain/Money'

export class Income {
  private constructor(readonly id: string, readonly name: string, readonly amount: Money) {}

  static create(id: string, name: string, amount: Money): Income {
    if (!id.trim()) throw new RangeError('Income id is required')
    if (!name.trim()) throw new RangeError('Income name is required')
    if (amount.isNegative()) throw new RangeError('Income amount must not be negative')
    return new Income(id, name, amount)
  }
}
