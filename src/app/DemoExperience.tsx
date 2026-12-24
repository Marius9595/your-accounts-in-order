import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import { AppShell } from '../shared/ui/shell/AppShell'
import { localizedPath, restoreBackupHash, type RouteId } from '../shared/ui/routing/routes'
import { useCurrentLocale } from '../shared/ui/routing/useLocalizedNav'
import { useDemoSession } from './AppServicesProvider'
import { QuickExpense } from './QuickExpense'
import styles from './DemoBanner.module.css'

const steps = [
  { id: 'welcome', route: undefined },
  { id: 'dashboard', route: 'dashboard' },
  { id: 'accounts', route: 'accountsCatalog' },
  { id: 'commitments', route: 'commitments' },
  { id: 'quickExpense', route: 'dashboard' },
  { id: 'expenses', route: 'expenses' },
  { id: 'analytics', route: 'analytics' },
  { id: 'closing', route: 'monthClosing' },
  { id: 'finish', route: undefined },
] as const satisfies readonly { id: string; route: RouteId | undefined }[]
const lastStep = steps.length - 1

export function DemoExperience() {
  const { t } = useTranslation('common')
  const demo = useDemoSession()
  const locale = useCurrentLocale()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [index, setIndex] = useState(0)
  const [confirmExit, setConfirmExit] = useState(false)
  const [discarding, setDiscarding] = useState(false)
  const [error, setError] = useState<'discardError' | 'dismissError' | null>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const step = steps[index]
  const route = step.route && localizedPath(locale, step.route)
  const highlight = demo.tourVisible && route === pathname

  useEffect(() => {
    if (demo.tourVisible) title.current?.focus()
  }, [demo.tourVisible, index])

  function goToStep(next: number) {
    setIndex(next)
    const route = steps[next].route
    if (route) void navigate(localizedPath(locale, route), { replace: true })
  }

  function keepExploring() {
    try {
      demo.dismissTour()
    } catch (cause: unknown) {
      console.error('Unable to dismiss demo tour', cause)
      setError('dismissError')
    }
  }

  async function leaveDemo(destination: 'dashboard' | 'settings') {
    setDiscarding(true)
    setError(null)
    try {
      await demo.discard()
      const path = localizedPath(locale, destination)
      await navigate(destination === 'settings' ? `${path}${restoreBackupHash}` : path, { replace: true })
    } catch (cause: unknown) {
      console.error('Unable to leave demo', cause)
      setError('discardError')
    } finally {
      setDiscarding(false)
    }
  }

  return (
    <>
      <aside className={styles.banner} aria-label={t('demo.banner')}>
        <p>{t('demo.banner')}</p>
        {confirmExit ? <>
          <p>{t('demo.confirmText')}</p>
          <div className={styles.actions}>
            <button type="button" disabled={discarding} onClick={() => { void leaveDemo('dashboard') }}>{t('demo.confirm')}</button>
            <button type="button" disabled={discarding} onClick={() => { setConfirmExit(false); setError(null) }}>{t('demo.cancel')}</button>
          </div>
        </> : <button type="button" disabled={discarding} onClick={() => { setConfirmExit(true); setError(null) }}>{t('demo.leave')}</button>}
        {error === 'discardError' && confirmExit && <p role="alert">{t('demo.discardError')}</p>}
      </aside>
      <AppShell
        quickExpense={<QuickExpense highlighted={highlight && step.id === 'quickExpense'} />}
        highlight={highlight && step.id !== 'quickExpense' ? step.route : undefined}
        guide={demo.tourVisible && (
          <section className={styles.guide} aria-labelledby="demo-tour-title">
            <p className={styles.progress}>{t('demo.tour.progress', { current: index + 1, total: steps.length })}</p>
            <h2 id="demo-tour-title" ref={title} tabIndex={-1}>{t(`demo.tour.${step.id}.title`)}</h2>
            <p>{t(`demo.tour.${step.id}.description`)}</p>
            {error && !confirmExit && <p role="alert">{t(`demo.${error}`)}</p>}
            <div className={styles.actions}>
              {index === lastStep ? <>
                <button type="button" disabled={discarding || confirmExit} onClick={() => { void leaveDemo('dashboard') }}>{t('demo.tour.start')}</button>
                <button type="button" disabled={discarding || confirmExit} onClick={() => { void leaveDemo('settings') }}>{t('demo.tour.import')}</button>
                <button type="button" disabled={discarding} onClick={keepExploring}>{t('demo.cancel')}</button>
              </> : <>
                {index > 0 && <button type="button" onClick={() => goToStep(index - 1)}>{t('demo.tour.back')}</button>}
                <button type="button" onClick={() => goToStep(index + 1)}>{t('demo.tour.next')}</button>
                <button type="button" onClick={() => goToStep(lastStep)}>{t('demo.tour.skip')}</button>
              </>}
            </div>
          </section>
        )}
      />
    </>
  )
}
