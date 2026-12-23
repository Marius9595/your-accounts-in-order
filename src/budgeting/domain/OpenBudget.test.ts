import { describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { Account } from './Account'
import { FixedObligation } from './FixedObligation'
import { Income } from './Income'
import { OpenBudget } from './OpenBudget'

function createBudget() {
  const residual = Account.residual('residual')
  const food = Account.capped('food', 'Food', Money.fromEuros(300))
  const bank = Account.capped('bank', 'Savings', Money.fromEuros(100))
  return OpenBudget.create(
    FiscalMonth.of(2026, 12),
    [Income.create('salary', 'Salary', Money.fromEuros(2123.45))],
    [FixedObligation.recurring('rent', 'Rent', Money.fromEuros(1312.65))],
    [residual, food, bank],
  )
}

describe('OpenBudget', () => {
  it('calculates disposable income and residual allocation', () => {
    const budget = createBudget()

    const disposableIncome = budget.disposableIncome()
    const residualAllocation = budget.residualAllocation()

    expect(disposableIncome.cents).toBe(81080)
    expect(residualAllocation.cents).toBe(41080)
  })

  it('totals monthly obligations by horizon regardless of payment status', () => {
    const budget = OpenBudget.create(FiscalMonth.of(2026, 12), [], [
      FixedObligation.recurring('rent', 'Rent', Money.fromCents(100), 'PAID'),
      FixedObligation.installment('short', 'Short', Money.fromCents(200), 6),
      FixedObligation.installment('medium', 'Medium', Money.fromCents(300), 24),
      FixedObligation.installment('long', 'Long', Money.fromCents(400), 25),
    ], [Account.residual('residual')])

    const totals = (['FIXED', 'SHORT_TERM', 'MEDIUM_TERM', 'LONG_TERM'] as const)
      .map((horizon) => budget.totalObligationsByHorizon(horizon).cents)

    expect(totals).toEqual([100, 200, 300, 400])
  })

  it('detects over-allocation', () => {
    const residual = Account.residual('residual')
    const tooMuch = Account.capped('too-much', 'Too much', Money.fromEuros(900))

    const budget = OpenBudget.create(
      FiscalMonth.of(2026, 12),
      [Income.create('salary', 'Salary', Money.fromEuros(2123.45))],
      [FixedObligation.recurring('rent', 'Rent', Money.fromEuros(1312.65))],
      [residual, tooMuch],
    )

    const overAllocated = budget.isOverAllocated()

    expect(overAllocated).toBe(true)
  })

  it('calculates current account balances and bank reconciliation', () => {
    const budget = createBudget()

    const transactions = [
      { accountId: 'food', amount: Money.fromEuros(113.27) },
      { accountId: 'residual', amount: Money.fromEuros(499.31) },
    ]

    const foodBalance = budget.accountBalance('food', transactions)
    const availableNow = budget.availableNow(transactions)
    const expectedBankBalance = budget.expectedBankBalance(transactions, Money.zero())

    expect(foodBalance.cents).toBe(18673)
    expect(availableNow.cents).toBe(19822)
    expect(expectedBankBalance.cents).toBe(151087)
  })

  it('requires exactly one residual account', () => {
    const createBudgetWithoutResidual = () => OpenBudget.create(FiscalMonth.of(2026, 12), [], [], [
      Account.capped('food', 'Food', Money.fromEuros(100)),
    ])

    expect(createBudgetWithoutResidual).toThrow(RangeError)
  })

  it('rejects a balance request for an unknown account', () => {
    const budget = createBudget()

    const balance = () => budget.accountBalance('missing', [])

    expect(balance).toThrow(RangeError)
  })

  it('closes with surplus and frees installment liquidity', () => {
    const residual = Account.residual('residual')
    const budget = OpenBudget.create(
      FiscalMonth.of(2026, 12),
      [Income.create('salary', 'Salary', Money.fromEuros(2000))],
      [FixedObligation.installment('loan', 'Loan', Money.fromEuros(65), 1)],
      [residual],
    )

    const { budget: closed, report } = budget.close([], new Date('2026-12-31T12:00:00Z'))

    expect(closed.surplus.cents).toBe(193500)
    expect(report.finishedObligations).toHaveLength(1)
    expect(report.monthlyLiquidityReleased.cents).toBe(6500)
  })

  it('opens the next month and extinguishes final installments', () => {
    const residual = Account.residual('residual')
    const budget = OpenBudget.create(
      FiscalMonth.of(2026, 12),
      [Income.create('salary', 'Salary', Money.fromEuros(2000))],
      [
        FixedObligation.installment('loan', 'Loan', Money.fromEuros(65), 1),
        FixedObligation.installment('car', 'Car', Money.fromEuros(100), 12),
      ],
      [residual],
    )

    const next = budget.openNextMonth(FiscalMonth.of(2027, 1))

    expect(next.obligations).toHaveLength(1)
    expect(next.obligations[0].name).toBe('Car')
  })
})
