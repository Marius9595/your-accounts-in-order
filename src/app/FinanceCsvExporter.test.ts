import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { BackupData, BackupStore } from '../shared/infrastructure/backup/BackupStore'
import { InMemoryBackupStore } from '../shared/infrastructure/backup/InMemoryBackupStore'
import { repositoryImplementations } from '../shared/infrastructure/persistence/repositoryTestAdapters'
import { FinanceCsvExporter, type CsvLabels } from './FinanceCsvExporter'

const implementations = repositoryImplementations<BackupStore>(
  () => new InMemoryBackupStore(),
  async (db) => {
    const { DexieBackupStore } = await import('../shared/infrastructure/backup/DexieBackupStore')
    return new DexieBackupStore(db)
  },
)

const labels: CsvLabels = {
  period: 'Period', date: 'Date', transactionId: 'Transaction ID', accountId: 'Account ID',
  account: 'Account', description: 'Description', amount: 'Amount',
  state: 'State', income: 'Income', fixed: 'Fixed', paid: 'Paid', pending: 'Pending',
  expenses: 'Expenses', available: 'Available', closedAt: 'Closed at',
  open: 'Open', closed: 'Closed',
}

function data(): BackupData {
  const residual = { id: 'other', name: 'Other', allocation: { kind: 'RESIDUAL' as const }, status: 'ACTIVE' as const }
  const current = { id: 'food', name: 'Groceries', allocation: { kind: 'CAPPED' as const, limitCents: 5000 }, status: 'ACTIVE' as const }
  const savings = { id: 'savings', name: 'Savings', allocation: { kind: 'CAPPED' as const, limitCents: 0 }, status: 'ACTIVE' as const, role: 'SAVINGS' as const }
  const historical = { ...current, name: 'Food; "old"' }
  const income = [{ id: 'income', name: 'Income', amountCents: 100000 }]
  return {
    accounts: [current, residual, savings],
    budgets: [
      { periodKey: '2026-11', state: 'CLOSED', incomes: income, obligations: [
        { id: 'rent', name: 'Rent', monthlyAmountCents: 20000, schedule: { kind: 'RECURRING' }, settlementStatus: 'PAID' },
        { id: 'loan', name: 'Loan', monthlyAmountCents: 5000, schedule: { kind: 'RECURRING' }, settlementStatus: 'PENDING' },
      ], accounts: [residual, historical, savings], surplusCents: 72900, closedAtIso: '2026-11-30T12:00:00.000Z' },
      { periodKey: '2026-12', state: 'OPEN', incomes: income, obligations: [
        { id: 'rent', name: 'Rent', monthlyAmountCents: 10000, schedule: { kind: 'RECURRING' }, settlementStatus: 'PENDING' },
      ], accounts: [residual, current, savings], surplusCents: 0, closedAtIso: null },
    ],
    transactions: [
      { id: 'old', amountCents: 2100, accountId: 'food', periodKey: '2026-11', bookedAtIso: '2026-11-03T00:00:00.000Z', description: '=SUM(1,2)' },
      { id: 'new', amountCents: 100001, accountId: 'food', periodKey: '2026-12', bookedAtIso: '2026-12-10T00:00:00.000Z', description: 'Line 1\r\n"Line 2"' },
    ],
    settings: [],
  }
}

describe.each(implementations)('CSV export ($name)', ({ create }) => {
  let store: BackupStore
  let exporter: FinanceCsvExporter
  let cleanup: () => Promise<void>

  beforeEach(async () => {
    const fixture = await create()
    store = fixture.repository
    cleanup = fixture.cleanup
    exporter = new FinanceCsvExporter(store)
  })

  afterEach(async () => { await cleanup() })

  it('exports historical and current expenses with Excel-safe text and localized decimals', async () => {
    await store.replace(data())

    const csv = await exporter.expenses('es', labels)

    expect(csv).toBe('\uFEFF"Period";"Date";"Transaction ID";"Account ID";"Account";"Description";"Amount"\r\n'
      + '"2026-11";"2026-11-03";"old";"food";"Food; ""old""";"\'=SUM(1,2)";21,00\r\n'
      + '"2026-12";"2026-12-10";"new";"food";"Groceries";"Line 1\r\n""Line 2""";1000,01\r\n')
  })

  it('exports monthly results using the historical snapshots and a negative current balance', async () => {
    await store.replace(data())

    const csv = await exporter.summaries('en', labels)

    expect(csv).toBe('\uFEFF"Period","State","Income","Fixed","Paid","Pending","Expenses","Available","Closed at"\r\n'
      + '"2026-11","Closed",1000.00,250.00,200.00,50.00,21.00,729.00,"2026-11-30T12:00:00.000Z"\r\n'
      + '"2026-12","Open",1000.00,100.00,0.00,100.00,1000.01,-100.01,""\r\n')
  })

  it('exports column headers even when there are no budgets or expenses', async () => {
    const expenses = await exporter.expenses('en', labels)
    const summaries = await exporter.summaries('es', labels)

    expect(expenses).toBe('\uFEFF"Period","Date","Transaction ID","Account ID","Account","Description","Amount"\r\n')
    expect(summaries).toBe('\uFEFF"Period";"State";"Income";"Fixed";"Paid";"Pending";"Expenses";"Available";"Closed at"\r\n')
  })

  it('preserves imported description whitespace while neutralizing formulas', async () => {
    const imported = data()
    imported.transactions[0].description = '  =1+1  '
    await store.replace(imported)

    const csv = await exporter.expenses('en', labels)

    expect(csv).toContain('"\'  =1+1  "')
  })

  it('rejects inconsistent data instead of silently omitting expenses', async () => {
    const invalid = data()
    invalid.transactions[0].accountId = 'missing'
    await store.replace(invalid)

    const result = exporter.expenses('en', labels)

    await expect(result).rejects.toThrow()
  })
})
