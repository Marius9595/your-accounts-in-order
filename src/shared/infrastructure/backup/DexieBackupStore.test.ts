import { describe, expect, it } from 'vitest'

describe.skipIf(import.meta.env.REPOSITORY_INTEGRATION_TESTS !== 'true')('Dexie backup transaction', () => {
  it('rolls back all stores when a write fails after clearing existing data', async () => {
    await import('fake-indexeddb/auto')
    const { FinanceDb } = await import('../persistence/FinanceDb')
    const { DexieBackupStore } = await import('./DexieBackupStore')
    const db = new FinanceDb(`backup-test-${crypto.randomUUID()}`)
    const store = new DexieBackupStore(db)
    const original = {
      budgets: [],
      accounts: [{ id: 'existing', name: 'Existing', status: 'ACTIVE' as const, allocation: { kind: 'RESIDUAL' as const } }],
      transactions: [],
      settings: [{ key: 'bankBuffer' as const, value: '100' }],
    }
    await store.replace(original)
    const failWrite = () => { throw new Error('Simulated storage failure') }
    db.accounts.hook('creating', failWrite)

    try {
      await expect(store.replace({ budgets: [], accounts: original.accounts, transactions: [], settings: [] })).rejects.toThrow('Simulated storage failure')

      expect(await store.read()).toEqual(original)
    } finally {
      db.accounts.hook('creating').unsubscribe(failWrite)
      await db.delete()
    }
  })
})
