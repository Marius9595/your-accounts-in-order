import { ClosedBudget } from '../domain/ClosedBudget'
import { OpenBudget, type BudgetTransaction } from '../domain/OpenBudget'

export function monthlySummary(budget: OpenBudget | ClosedBudget, transactions: readonly BudgetTransaction[]) {
  const snapshot = budget instanceof OpenBudget
    ? budget
    : OpenBudget.create(budget.period, budget.incomes, budget.obligations, budget.accounts)
  return {
    income: snapshot.totalIncome(),
    fixed: snapshot.totalFixedObligations(),
    paid: snapshot.paidObligations(),
    pending: snapshot.totalPendingPayments(),
    expenses: snapshot.totalVariableExpenses(transactions),
    available: budget instanceof ClosedBudget ? budget.surplus : snapshot.availableNow(transactions),
  }
}
