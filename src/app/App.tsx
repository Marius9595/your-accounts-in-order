import { useState, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { RouterProvider } from 'react-router-dom'
import { applyPwaUpdate, isPwaUpdateAvailable, subscribeToPwaUpdate } from '../shared/infrastructure/pwa/registerSw'
import { AppServicesProvider, useDemoSession } from './AppServicesProvider'
import { router } from './router'
import styles from './PwaUpdate.module.css'

export default function App() {
  return <AppServicesProvider><AppContent /></AppServicesProvider>
}

function AppContent() {
  const { t } = useTranslation('common')
  const demo = useDemoSession()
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
    <>
      {updateAvailable && (
        <aside className={styles.notice} aria-label={t('shell.updateAvailable')}>
          <p role="status">{t('shell.updateAvailable')} {t('shell.updateWarning')}</p>
          {updateError && <p role="alert">{t('shell.updateError')}</p>}
          <button type="button" disabled={updating} onClick={() => { void update() }}>{t('shell.update')}</button>
        </aside>
      )}
      <RouterProvider key={demo.name ?? 'personal'} router={router} />
    </>
  )
}
