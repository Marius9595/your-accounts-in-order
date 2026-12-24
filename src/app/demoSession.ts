import { FinanceDb } from '../shared/infrastructure/persistence/FinanceDb'
import type { BackupData } from '../shared/infrastructure/backup/BackupStore'
import { validateBackup } from './validateBackup'

export type DemoStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const sessionKey = 'your-accounts-demo-database'
const firstVisitKey = 'your-accounts-first-visit'
const dismissedTourKey = 'your-accounts-dismissed-demo-tour'
const demoNamePattern = /^your-accounts-in-order-demo-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

export async function openInitialDemo(
  local: DemoStorage,
  session: DemoStorage,
  personal: FinanceDb,
  create: () => Promise<string>,
): Promise<string | null> {
  const active = readDemoName(session)
  if (local.getItem(firstVisitKey) !== null) return active

  let name = active
  if (name === null) {
    const hasPersonalData = await personal.transaction('r', personal.budgets, personal.accounts, personal.transactions, personal.settings, async () => {
      const counts = await Promise.all([personal.budgets.count(), personal.accounts.count(), personal.transactions.count(), personal.settings.count()])
      return counts.some((count) => count > 0)
    })
    if (!hasPersonalData) name = await create()
  }
  local.setItem(firstVisitKey, 'seen')
  return name
}

export function isDemoTourDismissed(storage: DemoStorage, name: string): boolean {
  return storage.getItem(dismissedTourKey) === name
}

export function dismissDemoTour(storage: DemoStorage, name: string): void {
  storage.setItem(dismissedTourKey, name)
}

export function readDemoName(storage: DemoStorage): string | null {
  const name = storage.getItem(sessionKey)
  if (name !== null && !demoNamePattern.test(name)) throw new Error('Invalid demo database name')
  return name
}

export async function startDemo(storage: DemoStorage, id: string, data: BackupData): Promise<string> {
  if (readDemoName(storage) !== null) throw new Error('A demo session is already active')
  const name = `your-accounts-in-order-demo-${id}`
  if (!demoNamePattern.test(name)) throw new Error('Invalid demo identifier')
  validateBackup(data)
  const db = new FinanceDb(name)
  let seeded = false
  try {
    await db.transaction('rw', db.budgets, db.accounts, db.transactions, db.settings, async () => {
      const counts = await Promise.all([db.budgets.count(), db.accounts.count(), db.transactions.count(), db.settings.count()])
      if (counts.some((count) => count !== 0)) throw new Error('Demo database already contains data')
      await db.budgets.bulkAdd(data.budgets)
      await db.accounts.bulkAdd(data.accounts)
      await db.transactions.bulkAdd(data.transactions)
      await db.settings.bulkAdd(data.settings)
    })
    seeded = true
    storage.setItem(sessionKey, name)
    return name
  } catch (error: unknown) {
    if (seeded) {
      try {
        await db.delete()
      } catch (cleanupError: unknown) {
        throw new AggregateError([error, cleanupError], 'Unable to start and clean up demo')
      }
    }
    throw error
  } finally {
    db.close()
  }
}

export async function discardDemo(storage: DemoStorage, db: FinanceDb): Promise<void> {
  if (!demoNamePattern.test(db.name) || readDemoName(storage) !== db.name) throw new Error('Not the active demo database')
  await db.delete()
  storage.removeItem(sessionKey)
}
