import { useState, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { RouterProvider } from 'react-router-dom'
import { applyPwaUpdate, isPwaUpdateAvailable, subscribeToPwaUpdate } from '../shared/infrastructure/pwa/registerSw'
import { AppServicesProvider } from './AppServicesProvider'
import { router } from './router'
import styles from './PwaUpdate.module.css'

export default function App() {
  const { t } = useTranslation('common')
  const updateAvailable = useSyncExternalStore(subscribeToPwaUpdate, isPwaUpdateAvailable)
  const [updating, setUpdating] = useState(false)
  const [updateError, setUpdateError] = useState(false)

  async function update() {
    setUpdating(true)
    setUpdateError(false)
    try {
      await applyPwaUpdate()
    } catch (error: unknown) {
      console.error('Unable to update service worker', error)
      setUpdateError(true)
      setUpdating(false)
    }
  }

  return (
    <AppServicesProvider>
      {updateAvailable && (
        <aside className={styles.notice} aria-label={t('shell.updateAvailable')}>
          <p role="status">{t('shell.updateAvailable')} {t('shell.updateWarning')}</p>
          {updateError && <p role="alert">{t('shell.updateError')}</p>}
          <button type="button" disabled={updating} onClick={() => { void update() }}>{t('shell.update')}</button>
        </aside>
      )}
      <RouterProvider router={router} />
    </AppServicesProvider>
  )
}
