import { createContext, useContext, type PropsWithChildren } from 'react'
import { financeDb } from '../shared/infrastructure/persistence/FinanceDb'
import { SystemClock } from '../shared/infrastructure/system/SystemClock'
import { CryptoIdGenerator } from '../shared/infrastructure/system/CryptoIdGenerator'
import { DexieBudgetRepository } from '../budgeting/infrastructure/DexieBudgetRepository'
import { DexieAccountRepository } from '../budgeting/infrastructure/DexieAccountRepository'
import { DexieExpenseRepository } from '../expenses/infrastructure/DexieExpenseRepository'
import { GetCurrentBudget } from '../budgeting/application/GetCurrentBudget'
import { ManageAccounts } from '../budgeting/application/ManageAccounts'
import { ManageObligations } from '../budgeting/application/ManageObligations'
import { ManageIncomes } from '../budgeting/application/ManageIncomes'
import { CloseMonth } from '../budgeting/application/CloseMonth'
import { RegisterExpense } from '../expenses/application/RegisterExpense'
import { UpdateExpense } from '../expenses/application/UpdateExpense'
import { DeleteExpense } from '../expenses/application/DeleteExpense'
import { SearchExpenses } from '../expenses/application/SearchExpenses'

interface Services {
  getCurrentBudget: GetCurrentBudget
  manageAccounts: ManageAccounts
  manageObligations: ManageObligations
  manageIncomes: ManageIncomes
  closeMonth: CloseMonth
  registerExpense: RegisterExpense
  updateExpense: UpdateExpense
  deleteExpense: DeleteExpense
  searchExpenses: SearchExpenses
}

const ServicesContext = createContext<Services | null>(null)

export function AppServicesProvider({ children }: PropsWithChildren) {
  const budgets = new DexieBudgetRepository(financeDb)
  const accounts = new DexieAccountRepository(financeDb)
  const expenses = new DexieExpenseRepository(financeDb)
  const clock = new SystemClock()
  const idGenerator = new CryptoIdGenerator()

  const services: Services = {
    getCurrentBudget: new GetCurrentBudget(budgets),
    manageAccounts: new ManageAccounts(accounts),
    manageObligations: new ManageObligations(budgets),
    manageIncomes: new ManageIncomes(budgets),
    closeMonth: new CloseMonth(budgets, expenses, clock),
    registerExpense: new RegisterExpense(expenses, clock, idGenerator),
    updateExpense: new UpdateExpense(expenses),
    deleteExpense: new DeleteExpense(expenses),
    searchExpenses: new SearchExpenses(expenses),
  }

  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>
}

export function useAppServices(): Services {
  const services = useContext(ServicesContext)
  if (!services) throw new Error('AppServicesProvider is missing')
  return services
}
