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
    [Income.create('salary', 'Salary', Money.fromEuros(1966.95))],
    [FixedObligation.recurring('rent', 'Rent', Money.fromEuros(1242.46))],
    [residual, food, bank],
  )
}

describe('OpenBudget', () => {
  it('calculates disposable income and residual allocation', () => {
    const budget = createBudget()

    const disposableIncome = budget.disposableIncome()
    const residualAllocation = budget.residualAllocation()

    expect(disposableIncome.cents).toBe(72449)
    expect(residualAllocation.cents).toBe(32449)
  })

  it('detects over-allocation', () => {
    const residual = Account.residual('residual')
    const tooMuch = Account.capped('too-much', 'Too much', Money.fromEuros(800))

    const budget = OpenBudget.create(
      FiscalMonth.of(2026, 12),
      [Income.create('salary', 'Salary', Money.fromEuros(1966.95))],
      [FixedObligation.recurring('rent', 'Rent', Money.fromEuros(1242.46))],
      [residual, tooMuch],
    )

    const overAllocated = budget.isOverAllocated()

    expect(overAllocated).toBe(true)
  })

  it('calculates current account balances and bank reconciliation', () => {
    const budget = createBudget()

    const transactions = [
      { accountId: 'food', amount: Money.fromEuros(104.86) },
      { accountId: 'residual', amount: Money.fromEuros(424) },
    ]

    const foodBalance = budget.accountBalance('food', transactions)
    const availableNow = budget.availableNow(transactions)
    const expectedBankBalance = budget.expectedBankBalance(transactions, Money.zero())

    expect(foodBalance.cents).toBe(19514)
    expect(availableNow.cents).toBe(19563)
    expect(expectedBankBalance.cents).toBe(143809)
  })

  it('requires exactly one residual account', () => {
    const createBudgetWithoutResidual = () => OpenBudget.create(FiscalMonth.of(2026, 12), [], [], [
      Account.capped('food', 'Food', Money.fromEuros(100)),
    ])

    expect(createBudgetWithoutResidual).toThrow(RangeError)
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
