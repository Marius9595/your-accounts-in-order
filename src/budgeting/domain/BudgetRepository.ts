import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { ClosedBudget } from './ClosedBudget'
import type { OpenBudget } from './OpenBudget'

export interface BudgetRepository {
  initialize(budget: OpenBudget): Promise<void>
  getCurrent(): Promise<OpenBudget | null>
  getOpen(month: FiscalMonth): Promise<OpenBudget | null>
  getClosed(month: FiscalMonth): Promise<ClosedBudget | null>
  saveOpen(budget: OpenBudget): Promise<void>
  saveClosed(budget: ClosedBudget): Promise<void>
  listClosed(): Promise<ClosedBudget[]>
  closeMonth(closed: ClosedBudget, open: OpenBudget): Promise<void>
}
