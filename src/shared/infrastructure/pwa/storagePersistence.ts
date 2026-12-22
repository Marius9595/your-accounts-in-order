export type StoragePersistenceStatus = 'checking' | 'persistent' | 'bestEffort' | 'unsupported' | 'error'

let status: StoragePersistenceStatus = 'checking'
let pending: Promise<void> | undefined
const listeners = new Set<() => void>()

function setStatus(next: StoragePersistenceStatus): void {
  status = next
  listeners.forEach((listener) => listener())
}

export function getStoragePersistenceStatus(): StoragePersistenceStatus {
  return status
}

export function subscribeToStoragePersistence(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function requestStoragePersistence(): Promise<void> {
  if (pending) return pending
  setStatus('checking')
  pending = (async () => {
    if (!navigator.storage?.persist) {
      setStatus('unsupported')
      return
    }

    try {
      const persistent = await navigator.storage.persist()
      setStatus(persistent ? 'persistent' : 'bestEffort')
    } catch (error: unknown) {
      console.error('Unable to request persistent storage', error)
      setStatus('error')
    }
  })().finally(() => { pending = undefined })
  return pending
}
