import { useState, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { RouterProvider } from 'react-router-dom'
import { applyPwaUpdate, isPwaUpdateAvailable, subscribeToPwaUpdate } from '../shared/infrastructure/pwa/registerSw'
import { AppServicesProvider, useDemoSession } from './AppServicesProvider'
import { router } from './router'
import { localizedPath } from '../shared/ui/routing/routes'
import styles from './PwaUpdate.module.css'
import demoStyles from './DemoBanner.module.css'

export default function App() {
  return <AppServicesProvider><AppContent /></AppServicesProvider>
}

function AppContent() {
  const { t, i18n } = useTranslation('common')
  const demo = useDemoSession()
  const updateAvailable = useSyncExternalStore(subscribeToPwaUpdate, isPwaUpdateAvailable)
  const [updating, setUpdating] = useState(false)
  const [updateError, setUpdateError] = useState(false)
  const [confirmDemoExit, setConfirmDemoExit] = useState(false)
  const [discardingDemo, setDiscardingDemo] = useState(false)
  const [demoError, setDemoError] = useState(false)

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

  async function leaveDemo() {
    setDiscardingDemo(true)
    setDemoError(false)
    try {
      await demo.discard()
      setConfirmDemoExit(false)
      await router.navigate(localizedPath(i18n.language === 'en' ? 'en' : 'es', 'dashboard'))
    } catch (error: unknown) {
      console.error('Unable to discard demo', error)
      setDemoError(true)
    } finally {
      setDiscardingDemo(false)
    }
  }

  return (
    <>
      {demo.name !== null && (
        <aside className={demoStyles.banner} aria-label={t('demo.banner')}>
          <p>{t('demo.banner')}</p>
          {confirmDemoExit
            ? <>
                <p>{t('demo.confirmText')}</p>
                <div className={demoStyles.actions}>
                  <button type="button" disabled={discardingDemo} onClick={() => { void leaveDemo() }}>{t('demo.confirm')}</button>
                  <button type="button" disabled={discardingDemo} onClick={() => setConfirmDemoExit(false)}>{t('demo.cancel')}</button>
                </div>
              </>
            : <button type="button" onClick={() => setConfirmDemoExit(true)}>{t('demo.leave')}</button>}
          {demoError && <p role="alert">{t('demo.discardError')}</p>}
        </aside>
      )}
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
