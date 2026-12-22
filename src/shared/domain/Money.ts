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

  static fromDecimal(text: string): Money {
    const match = /^([+-]?)(\d+)(?:[.,](\d{1,2}))?$/.exec(text.trim())
    if (!match) throw new RangeError('Invalid decimal money amount')
    const magnitude = BigInt(match[2]) * 100n + BigInt((match[3] ?? '').padEnd(2, '0'))
    const cents = match[1] === '-' ? -magnitude : magnitude
    const value = Number(cents)
    if (!Number.isSafeInteger(value)) throw new RangeError('Money cents must be a safe integer')
    return Money.fromCents(value)
  }

  toDecimal(): string {
    const value = BigInt(this.cents)
    const magnitude = value < 0n ? -value : value
    return `${value < 0n ? '-' : ''}${magnitude / 100n}.${String(magnitude % 100n).padStart(2, '0')}`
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
