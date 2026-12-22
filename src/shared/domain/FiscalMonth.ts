export class FiscalMonth {
  private constructor(readonly year: number, readonly month: number) {}

  static of(year: number, month: number): FiscalMonth {
    if (!Number.isInteger(year) || year < 0) throw new RangeError('Invalid fiscal year')
    if (!Number.isInteger(month) || month < 1 || month > 12) throw new RangeError('Invalid fiscal month')
    return new FiscalMonth(year, month)
  }

  static fromKey(key: string): FiscalMonth {
    const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(key)
    if (!match) throw new RangeError(`Invalid fiscal month key: ${key}`)
    return FiscalMonth.of(Number(match[1]), Number(match[2]))
  }

  toKey(): string {
    return `${this.year}-${String(this.month).padStart(2, '0')}`
  }

  next(): FiscalMonth {
    return this.month === 12
      ? FiscalMonth.of(this.year + 1, 1)
      : FiscalMonth.of(this.year, this.month + 1)
  }

  previous(): FiscalMonth {
    return this.month === 1
      ? FiscalMonth.of(this.year - 1, 12)
      : FiscalMonth.of(this.year, this.month - 1)
  }

  compareTo(other: FiscalMonth): number {
    return this.year === other.year ? this.month - other.month : this.year - other.year
  }

  equals(other: FiscalMonth): boolean {
    return this.compareTo(other) === 0
  }
}
