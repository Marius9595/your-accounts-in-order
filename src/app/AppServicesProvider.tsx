import { createContext, useContext, useMemo, type PropsWithChildren } from 'react'
import { financeDb } from '../shared/infrastructure/persistence/FinanceDb'
import { SystemClock } from '../shared/infrastructure/system/SystemClock'
import { CryptoIdGenerator } from '../shared/infrastructure/system/CryptoIdGenerator'
import type { IdGenerator } from '../shared/domain/IdGenerator'
import { DexieBudgetRepository } from '../budgeting/infrastructure/DexieBudgetRepository'
import { DexieAccountRepository } from '../budgeting/infrastructure/DexieAccountRepository'
import { DexieAccountBudgetRepository } from '../budgeting/infrastructure/DexieAccountBudgetRepository'
import { DexieExpenseRepository } from '../expenses/infrastructure/DexieExpenseRepository'
import { DexieBankBufferRepository } from '../budgeting/infrastructure/DexieBankBufferRepository'
import { GetCurrentBudget } from '../budgeting/application/GetCurrentBudget'
import { GetDashboard } from '../budgeting/application/GetDashboard'
import { InitializeBudget } from '../budgeting/application/InitializeBudget'
import { ManageAccounts } from '../budgeting/application/ManageAccounts'
import { ManageObligations } from '../budgeting/application/ManageObligations'
import { ManageIncomes } from '../budgeting/application/ManageIncomes'
import { CloseMonth } from '../budgeting/application/CloseMonth'
import { RegisterExpense } from '../expenses/application/RegisterExpense'
import { UpdateExpense } from '../expenses/application/UpdateExpense'
import { DeleteExpense } from '../expenses/application/DeleteExpense'
import { SearchExpenses } from '../expenses/application/SearchExpenses'

interface Services {
  idGenerator: IdGenerator
  getCurrentBudget: GetCurrentBudget
  getDashboard: GetDashboard
  initializeBudget: InitializeBudget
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
  const services = useMemo<Services>(() => {
    const budgets = new DexieBudgetRepository(financeDb)
    const accounts = new DexieAccountRepository(financeDb)
    const expenses = new DexieExpenseRepository(financeDb)
    const bankBuffer = new DexieBankBufferRepository(financeDb)
    const clock = new SystemClock()
    const idGenerator = new CryptoIdGenerator()

    return {
      idGenerator,
      getCurrentBudget: new GetCurrentBudget(budgets),
      getDashboard: new GetDashboard(budgets, expenses, bankBuffer),
      initializeBudget: new InitializeBudget(budgets, clock, idGenerator),
      manageAccounts: new ManageAccounts(accounts, new DexieAccountBudgetRepository(financeDb)),
      manageObligations: new ManageObligations(budgets),
      manageIncomes: new ManageIncomes(budgets),
      closeMonth: new CloseMonth(budgets, expenses, clock),
      registerExpense: new RegisterExpense(expenses, clock, idGenerator),
      updateExpense: new UpdateExpense(expenses),
      deleteExpense: new DeleteExpense(expenses),
      searchExpenses: new SearchExpenses(expenses),
    }
  }, [])

  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>
}

export function useAppServices(): Services {
  const services = useContext(ServicesContext)
  if (!services) throw new Error('AppServicesProvider is missing')
  return services
}
