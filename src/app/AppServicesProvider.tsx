import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react'
import { FinanceDb } from '../shared/infrastructure/persistence/FinanceDb'
import { SystemClock } from '../shared/infrastructure/system/SystemClock'
import { CryptoIdGenerator } from '../shared/infrastructure/system/CryptoIdGenerator'
import { DexieBackupStore } from '../shared/infrastructure/backup/DexieBackupStore'
import { JsonBackupService } from '../shared/infrastructure/backup/JsonBackupService'
import type { IdGenerator } from '../shared/domain/IdGenerator'
import type { Clock } from '../shared/domain/Clock'
import { DexieBudgetRepository } from '../budgeting/infrastructure/DexieBudgetRepository'
import { DexieMonthClosingRepository } from '../budgeting/infrastructure/DexieMonthClosingRepository'
import { DexieAccountRepository } from '../budgeting/infrastructure/DexieAccountRepository'
import { DexieAccountBudgetRepository } from '../budgeting/infrastructure/DexieAccountBudgetRepository'
import { DexieExpenseRepository } from '../expenses/infrastructure/DexieExpenseRepository'
import { DexieExpenseEntryRepository } from '../expenses/infrastructure/DexieExpenseEntryRepository'
import { DexieBankBufferRepository } from '../budgeting/infrastructure/DexieBankBufferRepository'
import { GetCurrentBudget } from '../budgeting/application/GetCurrentBudget'
import { GetDashboard } from '../budgeting/application/GetDashboard'
import { InitializeBudget } from '../budgeting/application/InitializeBudget'
import { ManageAccounts } from '../budgeting/application/ManageAccounts'
import { ManageObligations } from '../budgeting/application/ManageObligations'
import { ManageIncomes } from '../budgeting/application/ManageIncomes'
import { ManageBankBuffer } from '../budgeting/application/ManageBankBuffer'
import { CloseMonth } from '../budgeting/application/CloseMonth'
import { RegisterExpense } from '../expenses/application/RegisterExpense'
import { UpdateExpense } from '../expenses/application/UpdateExpense'
import { DeleteExpense } from '../expenses/application/DeleteExpense'
import { SearchExpenses } from '../expenses/application/SearchExpenses'
import { GetExpenseLedger } from '../expenses/application/GetExpenseLedger'
import { GetAccountCalibration } from '../analytics/application/GetAccountCalibration'
import { GetLiquidityRadar } from '../analytics/application/GetLiquidityRadar'
import { GetBurnRate } from '../analytics/application/GetBurnRate'
import { GetSavingsEvolution } from '../analytics/application/GetSavingsEvolution'
import { validateBackup } from './validateBackup'
import { FinanceCsvExporter } from './FinanceCsvExporter'

interface Services {
  idGenerator: IdGenerator
  clock: Clock
  getCurrentBudget: GetCurrentBudget
  getDashboard: GetDashboard
  initializeBudget: InitializeBudget
  manageAccounts: ManageAccounts
  manageObligations: ManageObligations
  manageIncomes: ManageIncomes
  manageBankBuffer: ManageBankBuffer
  closeMonth: CloseMonth
  registerExpense: RegisterExpense
  updateExpense: UpdateExpense
  deleteExpense: DeleteExpense
  searchExpenses: SearchExpenses
  getExpenseLedger: GetExpenseLedger
  getAccountCalibration: GetAccountCalibration
  getLiquidityRadar: GetLiquidityRadar
  getBurnRate: GetBurnRate
  getSavingsEvolution: GetSavingsEvolution
  backup: JsonBackupService
  csv: FinanceCsvExporter
}

const financeDb = new FinanceDb()
const ServicesContext = createContext<Services | null>(null)
const ExpenseChangesContext = createContext<{ revision: number; notify(): void } | null>(null)

export function AppServicesProvider({ children }: PropsWithChildren) {
  const [revision, setRevision] = useState(0)
  const services = useMemo<Services>(() => {
    const budgets = new DexieBudgetRepository(financeDb)
    const accounts = new DexieAccountRepository(financeDb)
    const expenses = new DexieExpenseRepository(financeDb)
    const expenseEntries = new DexieExpenseEntryRepository(financeDb)
    const bankBuffer = new DexieBankBufferRepository(financeDb)
    const clock = new SystemClock()
    const idGenerator = new CryptoIdGenerator()
    const backupStore = new DexieBackupStore(financeDb)

    return {
      idGenerator,
      clock,
      getCurrentBudget: new GetCurrentBudget(budgets),
      getDashboard: new GetDashboard(budgets, expenses, bankBuffer),
      initializeBudget: new InitializeBudget(budgets, clock, idGenerator),
      manageAccounts: new ManageAccounts(accounts, new DexieAccountBudgetRepository(financeDb)),
      manageObligations: new ManageObligations(budgets),
      manageIncomes: new ManageIncomes(budgets),
      manageBankBuffer: new ManageBankBuffer(bankBuffer),
      closeMonth: new CloseMonth(new DexieMonthClosingRepository(financeDb), clock),
      registerExpense: new RegisterExpense(expenseEntries, clock, idGenerator),
      updateExpense: new UpdateExpense(expenseEntries),
      deleteExpense: new DeleteExpense(expenseEntries),
      searchExpenses: new SearchExpenses(expenses),
      getExpenseLedger: new GetExpenseLedger(budgets, accounts, expenses),
      getAccountCalibration: new GetAccountCalibration(budgets, expenses),
      getLiquidityRadar: new GetLiquidityRadar(budgets),
      getBurnRate: new GetBurnRate(budgets, expenses, clock),
      getSavingsEvolution: new GetSavingsEvolution(budgets),
      backup: new JsonBackupService(backupStore, validateBackup),
      csv: new FinanceCsvExporter(backupStore),
    }
  }, [])

  return (
    <ServicesContext.Provider value={services}>
      <ExpenseChangesContext.Provider value={{ revision, notify: () => setRevision((value) => value + 1) }}>
        {children}
      </ExpenseChangesContext.Provider>
    </ServicesContext.Provider>
  )
}

export function useExpenseChanges() {
  const changes = useContext(ExpenseChangesContext)
  if (!changes) throw new Error('AppServicesProvider is missing')
  return changes
}

export function useAppServices(): Services {
  const services = useContext(ServicesContext)
  if (!services) throw new Error('AppServicesProvider is missing')
  return services
}
