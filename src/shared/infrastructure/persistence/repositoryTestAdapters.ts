import type { FinanceDb } from './FinanceDb'

interface RepositoryFixture<T> {
  repository: T
  cleanup(): Promise<void>
}

interface RepositoryImplementation<T> {
  name: string
  create(): Promise<RepositoryFixture<T>>
}

export function repositoryImplementations<T>(
  createMemory: () => T,
  createDexie: (db: FinanceDb) => Promise<T>,
): RepositoryImplementation<T>[] {
  const implementations: RepositoryImplementation<T>[] = [
    {
      name: 'in-memory',
      async create() {
        return { repository: createMemory(), async cleanup() {} }
      },
    },
  ]

  if (import.meta.env.REPOSITORY_INTEGRATION_TESTS === 'true') {
    implementations.push({
      name: 'Dexie',
      async create() {
        await import('fake-indexeddb/auto')
        const { FinanceDb } = await import('./FinanceDb')
        const db = new FinanceDb(`repository-test-${crypto.randomUUID()}`)
        try {
          return {
            repository: await createDexie(db),
            cleanup: () => db.delete(),
          }
        } catch (error) {
          await db.delete()
          throw error
        }
      },
    })
  }

  return implementations
}
