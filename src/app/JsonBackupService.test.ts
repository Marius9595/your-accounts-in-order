import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { BackupData } from '../shared/infrastructure/backup/BackupStore'
import { InMemoryBackupStore } from '../shared/infrastructure/backup/InMemoryBackupStore'
import { InvalidBackupError, JsonBackupService } from '../shared/infrastructure/backup/JsonBackupService'
import { repositoryImplementations } from '../shared/infrastructure/persistence/repositoryTestAdapters'
import { validateBackup } from './validateBackup'

const implementations = repositoryImplementations(
  () => new JsonBackupService(new InMemoryBackupStore(), validateBackup),
  async (db) => {
    const { DexieBackupStore } = await import('../shared/infrastructure/backup/DexieBackupStore')
    return new JsonBackupService(new DexieBackupStore(db), validateBackup)
  },
)

function sample(): BackupData {
  const residual = { id: 'other', name: 'Other', allocation: { kind: 'RESIDUAL' as const }, status: 'ACTIVE' as const }
  const archived = { id: 'old', name: 'Old', allocation: { kind: 'CAPPED' as const, limitCents: 5000 }, status: 'ARCHIVED' as const }
  const savings = { id: 'savings-id', name: 'Savings', allocation: { kind: 'CAPPED' as const, limitCents: 0 }, status: 'ACTIVE' as const, role: 'SAVINGS' as const }
  return {
    accounts: [archived, residual, savings],
    budgets: [
      { periodKey: '2026-11', state: 'CLOSED', incomes: [{ id: 'salary', name: 'Salary', amountCents: 100000 }], obligations: [], accounts: [residual, archived, savings], surplusCents: 99750, closedAtIso: '2026-11-30T12:00:00.000Z' },
      { periodKey: '2026-12', state: 'OPEN', incomes: [{ id: 'salary', name: 'Salary', amountCents: 100000 }], obligations: [{ id: 'loan', name: 'Loan', monthlyAmountCents: 5000, schedule: { kind: 'INSTALLMENT', remainingPayments: 2 }, settlementStatus: 'PENDING' }], accounts: [residual, savings], surplusCents: 0, closedAtIso: null },
    ],
    transactions: [{ id: 'expense', amountCents: 250, accountId: 'other', periodKey: '2026-11', bookedAtIso: '2026-11-10T00:00:00.000Z', description: 'Food' }],
    settings: [{ key: 'bankBuffer', value: '12345' }],
  }
}

function json(data: BackupData): string {
  return JSON.stringify({ format: 'your-accounts-in-order', version: 1, data })
}

describe.each(implementations)('JSON backup ($name)', ({ create }) => {
  let service: JsonBackupService
  let cleanup: () => Promise<void>

  beforeEach(async () => {
    const fixture = await create()
    service = fixture.repository
    cleanup = fixture.cleanup
  })

  afterEach(async () => { await cleanup() })

  it('restores the import example published in the documentation', async () => {
    const { default: example } = await import('../../docs/import/example.json?raw')

    await service.restore(example)

    const restored = JSON.parse(await service.export()).data
    expect(restored.budgets.map((budget: { periodKey: string; state: string }) => [budget.periodKey, budget.state])).toEqual([['2026-11', 'CLOSED'], ['2026-12', 'OPEN']])
    expect(restored.transactions).toHaveLength(2)
  })

  it('restores a complete export, replacing all existing data', async () => {
    const data = sample()
    await service.restore(json(data))
    const exported = await service.export()
    await service.restore(json({ budgets: [], accounts: [], transactions: [], settings: [] }))

    await service.restore(exported)

    expect(JSON.parse(await service.export())).toEqual(JSON.parse(json(data)))
    const restored = JSON.parse(exported)
    expect(restored.version).toBe(1)
    expect(restored.data.budgets[0]).toEqual(data.budgets[0])
    expect(restored.data.accounts.find((account: { role?: string }) => account.role === 'SAVINGS')).toEqual({
      id: 'savings-id', name: 'Savings', status: 'ACTIVE', role: 'SAVINGS',
      allocation: { kind: 'CAPPED', limitCents: 0 },
    })
  })

  it('rejects invalid files without modifying existing data', async () => {
    await service.restore(json(sample()))
    const before = await service.export()
    const missingAccount = sample()
    missingAccount.transactions[0].accountId = 'missing'
    const duplicate = sample()
    duplicate.budgets.push(duplicate.budgets[0])
    const invalidAmount = sample()
    invalidAmount.transactions[0].amountCents = 1.5
    const invalidDate = sample()
    invalidDate.budgets[0].closedAtIso = 'not a date'
    const wrongSurplus = sample()
    wrongSurplus.budgets[0].surplusCents = 1

    const unsupportedVersion = JSON.stringify({ format: 'your-accounts-in-order', version: 2, data: sample() })

    for (const invalid of ['{', unsupportedVersion, json(missingAccount), json(duplicate), json(invalidAmount), json(invalidDate), json(wrongSurplus)]) {
      await expect(service.restore(invalid)).rejects.toBeInstanceOf(InvalidBackupError)
    }

    expect(await service.export()).toBe(before)
  })

  it('round-trips an empty database', async () => {
    const exported = await service.export()

    await service.restore(exported)

    expect(JSON.parse(await service.export()).data).toEqual({ budgets: [], accounts: [], transactions: [], settings: [] })
  })

  it('rejects backups missing the savings account in the catalog or a budget without replacing data', async () => {
    await service.restore(json(sample()))
    const before = await service.export()
    const missingCatalog = sample()
    missingCatalog.accounts = missingCatalog.accounts.filter((account) => account.role !== 'SAVINGS')
    const missingClosed = sample()
    missingClosed.budgets[0].accounts = missingClosed.budgets[0].accounts.filter((account) => account.role !== 'SAVINGS')
    const missingOpen = sample()
    missingOpen.budgets[1].accounts = missingOpen.budgets[1].accounts.filter((account) => account.role !== 'SAVINGS')

    for (const invalid of [missingCatalog, missingClosed, missingOpen]) {
      await expect(service.restore(json(invalid))).rejects.toBeInstanceOf(InvalidBackupError)
    }

    expect(await service.export()).toBe(before)
  })

  it('restores a customized savings account without creating another one', async () => {
    const data = sample()
    const savings = {
      id: 'savings-id', name: 'Emergency', status: 'ACTIVE' as const, role: 'SAVINGS' as const,
      allocation: { kind: 'CAPPED' as const, limitCents: 2500 },
    }
    data.accounts = data.accounts.map((account) => account.role === 'SAVINGS' ? savings : account)
    data.budgets[1].accounts = data.budgets[1].accounts.map((account) => account.role === 'SAVINGS' ? savings : account)
    const backup = json(data)

    await service.restore(backup)

    const restored = JSON.parse(await service.export()).data
    expect(restored.accounts).toHaveLength(data.accounts.length)
    expect(restored.accounts).toEqual(expect.arrayContaining(data.accounts))
    expect(restored.budgets).toEqual(data.budgets)
    expect(restored.transactions).toEqual(data.transactions)
    expect(restored.settings).toEqual(data.settings)
  })
})
