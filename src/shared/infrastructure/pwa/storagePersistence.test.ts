import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  getStoragePersistenceStatus,
  requestStoragePersistence,
  subscribeToStoragePersistence,
} from './storagePersistence'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('storage persistence', () => {
  it.each([
    { granted: true, expected: 'persistent' },
    { granted: false, expected: 'bestEffort' },
  ] as const)('reports whether persistence was granted: $granted', async ({ granted, expected }) => {
    vi.stubGlobal('navigator', { storage: { persist: async () => granted } })
    const listener = vi.fn()
    const unsubscribe = subscribeToStoragePersistence(listener)

    await requestStoragePersistence()
    unsubscribe()

    expect(getStoragePersistenceStatus()).toBe(expected)
    expect(listener).toHaveBeenCalled()
  })

  it('reports an unsupported browser', async () => {
    vi.stubGlobal('navigator', {})

    await requestStoragePersistence()

    expect(getStoragePersistenceStatus()).toBe('unsupported')
  })

  it('reports a failure and allows a later retry', async () => {
    const persist = vi.fn().mockRejectedValueOnce(new Error('unavailable')).mockResolvedValueOnce(true)
    vi.stubGlobal('navigator', { storage: { persist } })
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {})

    await requestStoragePersistence()

    expect(getStoragePersistenceStatus()).toBe('error')
    expect(logError).toHaveBeenCalled()

    await requestStoragePersistence()

    expect(getStoragePersistenceStatus()).toBe('persistent')
  })
})
