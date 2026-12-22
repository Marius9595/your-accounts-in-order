import { describe, expect, it, vi } from 'vitest'
import { applyPwaUpdate, isPwaUpdateAvailable, registerPwa, subscribeToPwaUpdate } from './registerSw'

const worker = vi.hoisted(() => ({
  onNeedRefresh: undefined as (() => void) | undefined,
  update: vi.fn(async () => {}),
}))

vi.mock('virtual:pwa-register', () => ({
  registerSW: (options: { onNeedRefresh: () => void }) => {
    worker.onNeedRefresh = options.onNeedRefresh
    return worker.update
  },
}))

describe('PWA updates', () => {
  it('notifies subscribers of a waiting update and applies it only when requested', async () => {
    const listener = vi.fn()
    const unsubscribe = subscribeToPwaUpdate(listener)
    registerPwa()

    expect(isPwaUpdateAvailable()).toBe(false)
    expect(worker.update).not.toHaveBeenCalled()

    worker.onNeedRefresh?.()

    expect(isPwaUpdateAvailable()).toBe(true)
    expect(listener).toHaveBeenCalledOnce()
    expect(worker.update).not.toHaveBeenCalled()

    await applyPwaUpdate()
    unsubscribe()

    expect(worker.update).toHaveBeenCalledOnce()
  })
})
