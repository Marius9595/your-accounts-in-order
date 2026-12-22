import { describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { Account } from '../domain/Account'
import { FixedObligation } from '../domain/FixedObligation'
import { Income } from '../domain/Income'
import { OpenBudget } from '../domain/OpenBudget'
import { InMemoryBudgetRepository } from '../infrastructure/InMemoryBudgetRepository'
import { ManageObligations } from './ManageObligations'

describe('ManageObligations', () => {
  it('manages recurring and installment obligations and recalculates payments and bank balance', async () => {
    const period = FiscalMonth.of(2026, 12)
    const budgets = new InMemoryBudgetRepository()
    await budgets.initialize(OpenBudget.create(period, [Income.create('income', 'Salary', Money.fromCents(200000))], [], [Account.residual('other')]))
    const manage = new ManageObligations(budgets)

    await manage.addRecurring(period, 'rent', 'Rent', Money.fromCents(80000))
    await manage.addInstallment(period, 'loan', 'Loan', Money.fromCents(10000), 7)
    await manage.setSettlement(period, 'rent', 'PAID')
    const edited = await manage.edit(period, 'loan', 'Car', Money.fromCents(12500), { kind: 'INSTALLMENT', remainingPayments: 6 })

    expect(edited.totalFixedObligations().cents).toBe(92500)
    expect(edited.totalPendingPayments().cents).toBe(12500)
    expect(edited.expectedBankBalance([]).cents).toBe(120000)
    expect(edited.residualAllocation().cents).toBe(107500)
    expect(edited.obligations.find((obligation) => obligation.id === 'loan')?.horizon()).toBe('SHORT_TERM')
    expect((await budgets.getCurrent())?.obligations).toEqual(edited.obligations)
  })

  it('preserves settlement when editing and removes only the selected obligation', async () => {
    const period = FiscalMonth.of(2026, 12)
    const budgets = new InMemoryBudgetRepository()
    await budgets.initialize(OpenBudget.create(period, [], [
      FixedObligation.recurring('rent', 'Rent', Money.fromCents(100), 'PAID'),
      FixedObligation.recurring('other', 'Other', Money.fromCents(200)),
    ], [Account.residual('residual')]))
    const manage = new ManageObligations(budgets)

    const edited = await manage.edit(period, 'rent', 'Rent updated', Money.fromCents(300), { kind: 'INSTALLMENT', remainingPayments: 2 })
    const removed = await manage.remove(period, 'other')

    expect(edited.obligations[0].isPaid).toBe(true)
    expect(removed.obligations.map((obligation) => obligation.id)).toEqual(['rent'])
    expect(removed.totalPendingPayments().cents).toBe(0)
  })

  it('rejects invalid changes and duplicate or unknown identifiers without modifying the budget', async () => {
    const period = FiscalMonth.of(2026, 12)
    const budgets = new InMemoryBudgetRepository()
    const budget = OpenBudget.create(period, [], [FixedObligation.recurring('rent', 'Rent', Money.fromCents(100))], [Account.residual('residual')])
    await budgets.initialize(budget)
    const manage = new ManageObligations(budgets)

    const duplicate = manage.addRecurring(period, 'rent', 'Duplicate', Money.zero())
    const negative = manage.edit(period, 'rent', 'Rent', Money.fromCents(-1), { kind: 'RECURRING' })
    const invalidTerm = manage.edit(period, 'rent', 'Rent', Money.zero(), { kind: 'INSTALLMENT', remainingPayments: 0 })
    const unknown = manage.setSettlement(period, 'missing', 'PAID')

    await expect(duplicate).rejects.toThrow(RangeError)
    await expect(negative).rejects.toThrow(RangeError)
    await expect(invalidTerm).rejects.toThrow(RangeError)
    await expect(unknown).rejects.toThrow(RangeError)
    expect(await budgets.getCurrent()).toEqual(budget)
  })

  it('updates only the open month and rolls installments over with payment status reset', async () => {
    const period = FiscalMonth.of(2026, 12)
    const budgets = new InMemoryBudgetRepository()
    const budget = OpenBudget.create(period, [], [
      FixedObligation.installment('loan', 'Loan', Money.fromCents(100), 2, 'PAID'),
      FixedObligation.installment('last', 'Last', Money.fromCents(50), 1),
    ], [Account.residual('residual')])
    const closed = budget.close([], new Date('2026-12-31T12:00:00Z')).budget
    await budgets.saveClosed(closed)
    await budgets.saveOpen(budget.openNextMonth(period.next()))
    const manage = new ManageObligations(budgets)

    const next = await manage.edit(period.next(), 'loan', 'Loan updated', Money.fromCents(200), { kind: 'INSTALLMENT', remainingPayments: 1 })

    expect(next.obligations).toEqual([FixedObligation.installment('loan', 'Loan updated', Money.fromCents(200), 1)])
    expect((await budgets.getClosed(period))?.obligations).toEqual(closed.obligations)
  })
})
