import { beforeAll, describe, expect, it } from 'vitest'
import type { FinanceDb } from '../shared/infrastructure/persistence/FinanceDb'
import { createDemoData } from './createDemoData'
import type { DemoStorage } from './demoSession'

const labels = {
  residual: 'Other', savings: 'Savings', food: 'Food', leisure: 'Leisure',
  salary: 'Salary', rent: 'Rent', loan: 'Loan', expense: 'Example expense',
}

function storage(): DemoStorage {
  const values = new Map<string, string>()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value) },
    removeItem: (key) => { values.delete(key) },
  }
}

describe.skipIf(import.meta.env.REPOSITORY_INTEGRATION_TESTS !== 'true')('Demo session', () => {
  let Database: typeof FinanceDb
  let demoSession: typeof import('./demoSession')
  let BackupStore: typeof import('../shared/infrastructure/backup/DexieBackupStore').DexieBackupStore

  beforeAll(async () => {
    await import('fake-indexeddb/auto')
    Database = (await import('../shared/infrastructure/persistence/FinanceDb')).FinanceDb
    BackupStore = (await import('../shared/infrastructure/backup/DexieBackupStore')).DexieBackupStore
    demoSession = await import('./demoSession')
  })

  it('starts the demo only on the first visit and resumes it on reload', async () => {
    const personal = new Database(`personal-test-${crypto.randomUUID()}`)
    const local = storage()
    const session = storage()
    const data = createDemoData(new Date(2028, 0, 3, 12), labels)
    const open = () => demoSession.openInitialDemo(local, session, personal, () => demoSession.startDemo(session, crypto.randomUUID(), data))

    const name = await open()
    if (name === null) throw new Error('Expected the first visit to start a demo')
    const resumed = await open()
    await demoSession.discardDemo(session, new Database(name))
    const afterExit = await open()

    expect(resumed).toBe(name)
    expect(afterExit).toBeNull()
    expect(await personal.budgets.count()).toBe(0)
    await personal.delete()
  })

  it('keeps an existing user in personal mode even if only financial settings have been saved', async () => {
    const personal = new Database(`personal-test-${crypto.randomUUID()}`)
    await personal.settings.add({ key: 'bankBuffer', value: '10000' })
    const session = storage()

    const name = await demoSession.openInitialDemo(storage(), session, personal, () => {
      throw new Error('Returning users should not enter the demo')
    })

    expect(name).toBeNull()
    expect(await personal.settings.get('bankBuffer')).toEqual({ key: 'bankBuffer', value: '10000' })
    await personal.delete()
  })

  it('creates and deletes isolated example data without changing personal data', async () => {
    const personal = new Database(`personal-test-${crypto.randomUUID()}`)
    const saved = createDemoData(new Date(2027, 0, 3, 12), labels)
    const personalStore = new BackupStore(personal)
    await personalStore.replace(saved)
    const before = await personalStore.read()
    const session = storage()
    const demoData = createDemoData(new Date(2028, 0, 3, 12), labels)

    const name = await demoSession.startDemo(session, crypto.randomUUID(), demoData)
    const example = new Database(name)
    const demoBeforeExit = await new BackupStore(example).read()
    await demoSession.discardDemo(session, example)

    expect(demoSession.readDemoName(session)).toBeNull()
    expect(demoBeforeExit.budgets.some((budget) => budget.periodKey === '2028-01')).toBe(true)
    expect(await personalStore.read()).toEqual(before)
    expect(await Database.exists(name)).toBe(false)
    await personal.delete()
  })

  it('rejects attempts to use a personal database as the demo', async () => {
    const session = storage()
    const personal = new Database(`personal-test-${crypto.randomUUID()}`)
    await personal.open()

    const discard = demoSession.discardDemo(session, personal)

    await expect(discard).rejects.toThrow()
    expect(await Database.exists(personal.name)).toBe(true)
    await personal.delete()
  })

  it('removes example data if the session cannot be saved', async () => {
    const id = crypto.randomUUID()
    const name = `your-accounts-in-order-demo-${id}`
    const session: DemoStorage = {
      ...storage(),
      setItem: () => { throw new Error('Storage unavailable') },
    }
    const data = createDemoData(new Date(2028, 0, 3, 12), labels)

    const start = demoSession.startDemo(session, id, data)

    await expect(start).rejects.toThrow('Storage unavailable')
    expect(await Database.exists(name)).toBe(false)
  })

  it('does not overwrite an existing demo database on an identifier collision', async () => {
    const id = crypto.randomUUID()
    const name = `your-accounts-in-order-demo-${id}`
    const original = new Database(name)
    const data = createDemoData(new Date(2028, 0, 3, 12), labels)
    const store = new BackupStore(original)
    await store.replace(data)
    const before = await store.read()

    const start = demoSession.startDemo(storage(), id, data)

    await expect(start).rejects.toThrow('Demo database already contains data')
    expect(await store.read()).toEqual(before)
    await original.delete()
  })
})
