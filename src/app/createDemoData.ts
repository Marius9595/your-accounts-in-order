import { Account } from '../budgeting/domain/Account'
import { FixedObligation } from '../budgeting/domain/FixedObligation'
import { Income } from '../budgeting/domain/Income'
import { OpenBudget } from '../budgeting/domain/OpenBudget'
import { accountToRecord, budgetToRecord } from '../budgeting/infrastructure/budgetMapper'
import { Transaction } from '../expenses/domain/Transaction'
import { transactionToRecord } from '../expenses/infrastructure/expenseMapper'
import { FiscalMonth } from '../shared/domain/FiscalMonth'
import { Money } from '../shared/domain/Money'
import type { BackupData } from '../shared/infrastructure/backup/BackupStore'

export interface DemoLabels {
  residual: string
  savings: string
  food: string
  leisure: string
  salary: string
  rent: string
  loan: string
  expense: string
}

export function createDemoData(now: Date, labels: DemoLabels): BackupData {
  if (!Number.isFinite(now.getTime())) throw new RangeError('Invalid current date')
  const current = FiscalMonth.of(now.getFullYear(), now.getMonth() + 1)
  const accounts = [
    Account.residual('demo-residual', labels.residual),
    Account.savings('demo-savings', labels.savings, Money.fromCents(15000)),
    Account.capped('demo-food', labels.food, Money.fromCents(30000)),
    Account.capped('demo-leisure', labels.leisure, Money.fromCents(12000)),
  ]
  const incomes = [Income.create('demo-salary', labels.salary, Money.fromCents(200000))]
  const expenses = [22000, 25000, 21000, 28000, 24000, 26000, 23000]
  const periods: FiscalMonth[] = [current]
  for (let index = 0; index < 6; index++) periods.unshift(periods[0].previous())

  const budgets: BackupData['budgets'] = []
  const transactions: BackupData['transactions'] = []
  periods.forEach((period, index) => {
    const obligations = [
      FixedObligation.recurring('demo-rent', labels.rent, Money.fromCents(70000), 'PAID'),
      FixedObligation.installment('demo-loan', labels.loan, Money.fromCents(10000), 9 - index, 'PENDING'),
    ]
    const budget = OpenBudget.create(period, incomes, obligations, accounts)
    const day = period.equals(current) ? Math.min(now.getDate(), 10) : 10
    const transaction = Transaction.create(
      `demo-expense-${period.toKey()}`, Money.fromCents(expenses[index]), 'demo-food', period,
      new Date(Date.UTC(period.year, period.month - 1, day, 12)), labels.expense,
    )
    transactions.push(transactionToRecord(transaction))
    if (period.equals(current)) {
      budgets.push(budgetToRecord(budget))
    } else {
      const closedAt = new Date(Date.UTC(period.year, period.month, 1, 12))
      budgets.push(budgetToRecord(budget.close([transaction], closedAt).budget))
    }
  })

  return { budgets, accounts: accounts.map(accountToRecord), transactions, settings: [] }
}
