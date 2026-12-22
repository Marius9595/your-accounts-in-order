import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { Money } from '../../shared/domain/Money'
import type { ClosedBudget } from './ClosedBudget'
import type { ClosingReport } from './ClosingReport'
import type { OpenBudget } from './OpenBudget'

export interface MonthClosingPreview {
  period: FiscalMonth
  report: ClosingReport
  pendingPayments: Money
  revision: string
}

export interface MonthClosingResult {
  closed: ClosedBudget
  open: OpenBudget
  report: ClosingReport
}

export class ClosingDataChangedError extends Error {
  constructor() {
    super('Budget or expenses changed since the closing preview')
  }
}

export interface MonthClosingRepository {
  preview(period: FiscalMonth): Promise<MonthClosingPreview>
  close(period: FiscalMonth, revision: string, closedAt: Date): Promise<MonthClosingResult>
}
