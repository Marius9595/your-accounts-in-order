import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react'
import { useTranslation } from 'react-i18next'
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
import { DexieAccountOrderRepository } from '../budgeting/infrastructure/DexieAccountOrderRepository'
import { ReorderAccounts } from '../budgeting/application/ReorderAccounts'
import { GetCurrentBudget } from '../budgeting/application/GetCurrentBudget'
import { GetDashboard } from '../budgeting/application/GetDashboard'
import { GetAccountsCatalog } from '../budgeting/application/GetAccountsCatalog'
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
import { createDemoData, type DemoLabels } from './createDemoData'
import { discardDemo, readDemoName, startDemo } from './demoSession'

interface Services {
  idGenerator: IdGenerator
  clock: Clock
  getCurrentBudget: GetCurrentBudget
  getDashboard: GetDashboard
  getAccountsCatalog: GetAccountsCatalog
  reorderAccounts: ReorderAccounts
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

const personalDb = new FinanceDb()
const ServicesContext = createContext<Services | null>(null)
const ExpenseChangesContext = createContext<{ revision: number; notify(): void } | null>(null)
const DemoContext = createContext<{
  name: string | null
  start(labels: DemoLabels): Promise<void>
  discard(): Promise<void>
} | null>(null)

export function AppServicesProvider({ children }: PropsWithChildren) {
  const { t } = useTranslation('common')
  const [revision, setRevision] = useState(0)
  const [demo, setDemo] = useState<{ name: string | null; error: boolean }>(() => {
    try {
      return { name: readDemoName(sessionStorage), error: false }
    } catch (error: unknown) {
      console.error('Unable to load demo session', error)
      return { name: null, error: true }
    }
  })
  const financeDb = useMemo(() => demo.name ? new FinanceDb(demo.name) : personalDb, [demo.name])
  const services = useMemo<Services>(() => {
    const budgets = new DexieBudgetRepository(financeDb)
    const accounts = new DexieAccountRepository(financeDb)
    const expenses = new DexieExpenseRepository(financeDb)
    const expenseEntries = new DexieExpenseEntryRepository(financeDb)
    const bankBuffer = new DexieBankBufferRepository(financeDb)
    const accountOrder = new DexieAccountOrderRepository(financeDb)
    const clock = new SystemClock()
    const idGenerator = new CryptoIdGenerator()
    const backupStore = new DexieBackupStore(financeDb)

    return {
      idGenerator,
      clock,
      getCurrentBudget: new GetCurrentBudget(budgets),
      getDashboard: new GetDashboard(budgets, expenses, bankBuffer, accountOrder),
      getAccountsCatalog: new GetAccountsCatalog(budgets, accounts, expenses, accountOrder),
      reorderAccounts: new ReorderAccounts(accountOrder),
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
  }, [financeDb])

  async function beginDemo(labels: DemoLabels) {
    if (demo.name !== null) throw new Error('Demo is already active')
    const data = createDemoData(services.clock.now(), labels)
    const name = await startDemo(sessionStorage, crypto.randomUUID(), data)
    setDemo({ name, error: false })
  }

  async function endDemo() {
    if (demo.name === null) throw new Error('No demo is active')
    await discardDemo(sessionStorage, financeDb)
    setDemo({ name: null, error: false })
  }

  if (demo.error) {
    return <div role="alert"><p>{t('demo.sessionError')}</p><button type="button" onClick={() => window.location.reload()}>{t('demo.retry')}</button></div>
  }

  return (
    <ServicesContext.Provider value={services}>
      <DemoContext.Provider value={{ name: demo.name, start: beginDemo, discard: endDemo }}>
        <ExpenseChangesContext.Provider value={{ revision, notify: () => setRevision((value) => value + 1) }}>
          {children}
        </ExpenseChangesContext.Provider>
      </DemoContext.Provider>
    </ServicesContext.Provider>
  )
}

export function useDemoSession() {
  const demo = useContext(DemoContext)
  if (!demo) throw new Error('AppServicesProvider is missing')
  return demo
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
