export class Money {
  private constructor(readonly cents: number) {}

  static zero(): Money {
    return new Money(0)
  }

  static fromCents(cents: number): Money {
    if (!Number.isSafeInteger(cents)) throw new RangeError('Money cents must be a safe integer')
    return new Money(cents)
  }

  static fromEuros(euros: number): Money {
    if (!Number.isFinite(euros)) throw new RangeError('Money euros must be finite')
    return new Money(Math.round((euros + Number.EPSILON) * 100))
  }

  add(other: Money): Money {
    return Money.fromCents(this.cents + other.cents)
  }

  subtract(other: Money): Money {
    return Money.fromCents(this.cents - other.cents)
  }

  multiply(factor: number): Money {
    if (!Number.isFinite(factor)) throw new RangeError('Multiplier must be finite')
    return Money.fromCents(Math.round(this.cents * factor))
  }

  negate(): Money {
    return this.multiply(-1)
  }

  isNegative(): boolean {
    return this.cents < 0
  }

  isZero(): boolean {
    return this.cents === 0
  }

  compareTo(other: Money): number {
    return this.cents - other.cents
  }

  equals(other: Money): boolean {
    return this.cents === other.cents
  }
}
