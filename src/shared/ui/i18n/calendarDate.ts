export function parseCalendarDate(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new RangeError('Invalid expense date')
  // Store the calendar day in UTC so it remains in the same budget period.
  const date = new Date(`${value}T12:00:00.000Z`)
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new RangeError('Invalid expense date')
  }
  return date
}

export function calendarDateValue(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function formatCalendarDate(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(date)
}
