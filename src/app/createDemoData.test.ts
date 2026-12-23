import { describe, expect, it } from 'vitest'
import { openBudgetFromRecord } from '../budgeting/infrastructure/budgetMapper'
import { createDemoData } from './createDemoData'
import { validateBackup } from './validateBackup'

const labels = {
  residual: 'Other', savings: 'Savings', food: 'Food', leisure: 'Leisure',
  salary: 'Salary', rent: 'Rent', loan: 'Loan', expense: 'Example expense',
}

describe('Demo data', () => {
  it('creates valid current and historical data around the current calendar month', () => {
    const now = new Date(2027, 0, 3, 12)

    const data = createDemoData(now, labels)

    expect(() => validateBackup(data)).not.toThrow()
    expect(data.budgets.filter((budget) => budget.state === 'CLOSED').map((budget) => budget.periodKey)).toEqual([
      '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12',
    ])
    const open = data.budgets.find((budget) => budget.state === 'OPEN')
    expect(open?.periodKey).toBe('2027-01')
    expect(data.transactions.some((transaction) => transaction.periodKey === '2027-01' && transaction.bookedAtIso.startsWith('2027-01-03'))).toBe(true)
    if (!open) throw new Error('Expected open demo budget')
    expect(openBudgetFromRecord(open).accounts.some((account) => account.isSavings)).toBe(true)
  })

  it('rejects an invalid current date', () => {
    const invalid = new Date(Number.NaN)

    const create = () => createDemoData(invalid, labels)

    expect(create).toThrow(RangeError)
  })
})
