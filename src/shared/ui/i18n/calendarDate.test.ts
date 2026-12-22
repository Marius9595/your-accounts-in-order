import { describe, expect, it } from 'vitest'
import { calendarDateValue, formatCalendarDate, parseCalendarDate } from './calendarDate'

describe('calendar dates', () => {
  it('preserves the selected day across input and display', () => {
    const input = '2026-12-31'

    const date = parseCalendarDate(input)

    expect(calendarDateValue(date)).toBe(input)
    expect(formatCalendarDate(date, 'en-GB')).toBe('31 Dec 2026')
  })

  it('rejects invalid dates rather than normalizing them', () => {
    const parse = () => parseCalendarDate('2026-02-30')

    expect(parse).toThrow(RangeError)
  })
})
