import type { FiscalMonth } from '../../shared/domain/FiscalMonth'

export type HistoryWindow = 3 | 6 | 12

export function selectHistoricalMonths<T extends { period: FiscalMonth }>(
  current: FiscalMonth,
  closed: readonly T[],
  window: HistoryWindow,
): T[] {
  if (window !== 3 && window !== 6 && window !== 12) throw new RangeError('Invalid history window')
  const seen = new Set<string>()
  return closed.filter((month) => {
    if (month.period.compareTo(current) >= 0) throw new Error('Inconsistent budget periods')
    const key = `${month.period.year}-${month.period.month}`
    if (seen.has(key)) throw new Error('Duplicate closed budget period')
    seen.add(key)
    const elapsed = (current.year - month.period.year) * 12 + current.month - month.period.month
    return elapsed <= window
  })
}
