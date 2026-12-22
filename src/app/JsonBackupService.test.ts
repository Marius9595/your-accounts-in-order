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
  return {
    accounts: [archived, residual],
    budgets: [
      { periodKey: '2026-11', state: 'CLOSED', incomes: [{ id: 'salary', name: 'Salary', amountCents: 100000 }], obligations: [], accounts: [residual, archived], surplusCents: 99750, closedAtIso: '2026-11-30T12:00:00.000Z' },
      { periodKey: '2026-12', state: 'OPEN', incomes: [{ id: 'salary', name: 'Salary', amountCents: 100000 }], obligations: [{ id: 'loan', name: 'Loan', monthlyAmountCents: 5000, schedule: { kind: 'INSTALLMENT', remainingPayments: 2 }, settlementStatus: 'PENDING' }], accounts: [residual], surplusCents: 0, closedAtIso: null },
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

  it('restores a complete export, replacing all existing data', async () => {
    const data = sample()
    await service.restore(json(data))
    const exported = await service.export()
    await service.restore(json({ budgets: [], accounts: [], transactions: [], settings: [] }))

    await service.restore(exported)

    expect(JSON.parse(await service.export())).toEqual(JSON.parse(json(data)))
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

    for (const invalid of ['{', '{"format":"your-accounts-in-order","version":2}', json(missingAccount), json(duplicate), json(invalidAmount), json(invalidDate), json(wrongSurplus)]) {
      await expect(service.restore(invalid)).rejects.toBeInstanceOf(InvalidBackupError)
    }

    expect(await service.export()).toBe(before)
  })

  it('round-trips an empty database', async () => {
    const exported = await service.export()

    await service.restore(exported)

    expect(JSON.parse(await service.export()).data).toEqual({ budgets: [], accounts: [], transactions: [], settings: [] })
  })
})
