import type { Clock } from '../../shared/domain/Clock'
import type { FiscalMonth } from '../../shared/domain/FiscalMonth'
import type { MonthClosingPreview, MonthClosingRepository, MonthClosingResult } from '../domain/MonthClosingRepository'

export class CloseMonth {
  constructor(private readonly closing: MonthClosingRepository, private readonly clock: Clock) {}

  preview(period: FiscalMonth): Promise<MonthClosingPreview> {
    return this.closing.preview(period)
  }

  execute(preview: MonthClosingPreview): Promise<MonthClosingResult> {
    return this.closing.close(preview.period, preview.revision, this.clock.now())
  }
}
