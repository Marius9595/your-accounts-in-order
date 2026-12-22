import { registerSW } from 'virtual:pwa-register'

let updateAvailable = false
let updateServiceWorker: (() => Promise<void>) | undefined
const listeners = new Set<() => void>()

export function subscribeToPwaUpdate(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function isPwaUpdateAvailable(): boolean {
  return updateAvailable
}

export async function applyPwaUpdate(): Promise<void> {
  if (!updateServiceWorker) throw new Error('Service worker is not registered')
  await updateServiceWorker()
}

export function registerPwa(): void {
  updateServiceWorker = registerSW({
    immediate: true,
    onNeedRefresh() {
      updateAvailable = true
      listeners.forEach((listener) => listener())
    },
    onRegisterError(error) {
      console.error('Unable to register service worker', error)
    },
  })
}
