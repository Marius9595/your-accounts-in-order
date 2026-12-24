import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import { Account } from './Account'
import { ClosedBudget } from './ClosedBudget'
import { ClosingReport } from './ClosingReport'
import type { FixedObligation, TermHorizon } from './FixedObligation'
import type { Income } from './Income'

export interface BudgetTransaction {
  accountId: string
  amount: Money
}

export class OpenBudget {
  readonly residualAccount: Account

  private constructor(
    readonly period: FiscalMonth,
    readonly incomes: readonly Income[],
    readonly obligations: readonly FixedObligation[],
    readonly accounts: readonly Account[],
  ) {
    this.residualAccount = accounts.find((account) => account.isResidual)!
  }

  static create(
    period: FiscalMonth,
    incomes: readonly Income[],
    obligations: readonly FixedObligation[],
    accounts: readonly Account[],
  ): OpenBudget {
    const residualAccounts = accounts.filter((account) => account.isResidual)
    if (residualAccounts.length !== 1) {
      throw new RangeError('An open budget must have exactly one residual account')
    }
    if (residualAccounts.some((account) => account.status !== 'ACTIVE')) {
      throw new RangeError('The residual account must be active')
    }
    if (accounts.filter((account) => account.isSavings).length > 1) {
      throw new RangeError('A budget cannot have multiple savings accounts')
    }
    return new OpenBudget(
      period,
      Object.freeze([...incomes]),
      Object.freeze([...obligations]),
      Object.freeze([...accounts]),
    )
  }

  totalIncome(): Money {
    return this.incomes.reduce((total, income) => total.add(income.amount), Money.zero())
  }

  totalFixedObligations(): Money {
    return this.obligations.reduce((total, obligation) => total.add(obligation.monthlyAmount), Money.zero())
  }

  totalObligationsByHorizon(horizon: TermHorizon): Money {
    return this.obligations
      .filter((obligation) => obligation.horizon() === horizon)
      .reduce((total, obligation) => total.add(obligation.monthlyAmount), Money.zero())
  }

  totalPendingPayments(): Money {
    return this.obligations
      .filter((obligation) => !obligation.isPaid)
      .reduce((total, obligation) => total.add(obligation.monthlyAmount), Money.zero())
  }

  disposableIncome(): Money {
    return this.totalIncome().subtract(this.totalFixedObligations())
  }

  residualAllocation(): Money {
    const manualTotal = this.accounts
      .filter((account) => account.status === 'ACTIVE' && account.allocation.kind === 'CAPPED')
      .reduce((total, account) => {
        if (account.allocation.kind === 'CAPPED') return total.add(account.allocation.limit)
        return total
      }, Money.zero())
    return this.disposableIncome().subtract(manualTotal)
  }

  isOverAllocated(): boolean {
    return this.residualAllocation().isNegative()
  }

  withAccount(account: Account, isNew: boolean): OpenBudget {
    const matches = this.accounts.filter((current) => current.id === account.id)
    if (matches.length > 1 || (isNew && matches.length !== 0)) {
      throw new Error('Duplicate account identifier')
    }
    if (matches.length === 1 && matches[0].isSavings !== account.isSavings) {
      throw new Error('Account identity cannot change')
    }
    const accounts = matches.length === 0
      ? [...this.accounts, account]
      : this.accounts.map((current) => current.id === account.id ? account : current)
    return OpenBudget.create(this.period, this.incomes, this.obligations, accounts)
  }

  withLimits(limits: ReadonlyMap<string, Money>): OpenBudget {
    for (const id of limits.keys()) {
      if (!this.accounts.some((account) => account.id === id)) throw new RangeError(`Unknown account: ${id}`)
    }
    const accounts = this.accounts.map((account) => {
      const limit = limits.get(account.id)
      return limit === undefined ? account : account.withLimit(limit)
    })
    return OpenBudget.create(this.period, this.incomes, this.obligations, accounts)
  }

  accountBalance(accountId: string, transactions: readonly BudgetTransaction[]): Money {
    return this.accountBreakdown(accountId, transactions).balance
  }

  accountBreakdown(accountId: string, transactions: readonly BudgetTransaction[]): { allocated: Money; spent: Money; balance: Money } {
    const account = this.accounts.find((candidate) => candidate.id === accountId)
    if (!account) throw new RangeError(`Unknown account: ${accountId}`)
    const spent = this.totalVariableExpenses(transactions.filter((transaction) => transaction.accountId === accountId))
    const allocated = account.allocation.kind === 'CAPPED' ? account.allocation.limit : this.residualAllocation()
    return { allocated, spent, balance: allocated.subtract(spent) }
  }

  totalVariableExpenses(transactions: readonly BudgetTransaction[]): Money {
    return transactions.reduce((total, transaction) => total.add(transaction.amount), Money.zero())
  }

  availableNow(transactions: readonly BudgetTransaction[]): Money {
    return this.disposableIncome().subtract(this.totalVariableExpenses(transactions))
  }

  expectedBankBalance(
    transactions: readonly BudgetTransaction[],
    bankBuffer: Money = Money.zero(),
  ): Money {
    return bankBuffer
      .add(this.totalIncome())
      .subtract(this.paidObligations())
      .subtract(this.totalVariableExpenses(transactions))
  }

  paidObligations(): Money {
    return this.obligations
      .filter((obligation) => obligation.isPaid)
      .reduce((total, obligation) => total.add(obligation.monthlyAmount), Money.zero())
  }

  closingReport(transactions: readonly BudgetTransaction[]): ClosingReport {
    const finishing = this.obligations
      .filter((obligation) => obligation.schedule.kind === 'INSTALLMENT' && obligation.schedule.remainingPayments === 1)
    const monthlyLiquidityReleased = finishing
      .reduce((total, obligation) => total.add(obligation.monthlyAmount), Money.zero())
    return ClosingReport.create(this.availableNow(transactions), finishing, monthlyLiquidityReleased)
  }

  close(
    transactions: readonly BudgetTransaction[],
    closedAt: Date,
  ): { budget: ClosedBudget; report: ClosingReport }
  close(
    closedAt: Date,
    transactions: readonly BudgetTransaction[],
  ): { budget: ClosedBudget; report: ClosingReport }
  close(
    first: readonly BudgetTransaction[] | Date,
    second: Date | readonly BudgetTransaction[],
  ): { budget: ClosedBudget; report: ClosingReport } {
    const transactions = Array.isArray(first) ? first : second as readonly BudgetTransaction[]
    const closedAt = first instanceof Date ? first : second as Date
    const report = this.closingReport(transactions)

    const budget = ClosedBudget.create(
      this.period,
      this.incomes,
      this.obligations,
      this.accounts,
      report.surplus,
      closedAt,
    )
    return {
      budget,
      report,
    }
  }

  openNextMonth(period: FiscalMonth): OpenBudget {
    if (!period.equals(this.period.next())) throw new RangeError('Next budget month must follow the current month')
    const nextObligations = this.obligations
      .map((obligation) => obligation.resetForNewMonth())
      .filter((obligation): obligation is FixedObligation => obligation !== null)
    const nextAccounts = this.accounts.filter((account) => account.status === 'ACTIVE')
    return OpenBudget.create(period, this.incomes, nextObligations, nextAccounts)
  }
}
