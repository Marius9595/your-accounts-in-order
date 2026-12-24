import { useEffect, type ReactNode } from 'react'
import { NavLink, Outlet, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { localizedPath, type RouteId } from '../routing/routes'
import type { Locale } from '../i18n/i18n'
import styles from './AppShell.module.css'

export function AppShell({ quickExpense, guide, highlight }: {
  quickExpense?: ReactNode
  guide?: ReactNode
  highlight?: RouteId
}) {
  const { t, i18n } = useTranslation('common')
  const { lang } = useParams<{ lang: string }>()
  const locale: Locale = lang === 'en' ? 'en' : 'es'

  useEffect(() => {
    document.documentElement.lang = locale
    void i18n.changeLanguage(locale)
  }, [i18n, locale])

  const links = [
    ['dashboard', 'nav.dashboard', 'M4 6h16v13H4z M4 10h16 M14 14h3'],
    ['commitments', 'nav.commitments', 'M20 6 9 17l-5-5'],
    ['expenses', 'nav.expenses', 'M4 6h16 M4 12h16 M4 18h12'],
    ['analytics', 'nav.analytics', 'M4 19h16 M7 15v-4 M12 15V5 M17 15V8'],
  ] as const

  const renderLink = ([routeId, label, icon]: (typeof links)[number]) => (
    <NavLink
      key={routeId}
      to={localizedPath(locale, routeId)}
      data-tour-highlight={highlight === routeId || undefined}
      className={({ isActive }) => `${styles.link}${isActive ? ` ${styles.active}` : ''}`}
    >
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d={icon} />
      </svg>
      <span>{t(label)}</span>
    </NavLink>
  )

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <span className={styles.brand}>{t('appName')}</span>
        <NavLink to={localizedPath(locale, 'settings')} className={styles.settings}>
          <span aria-hidden="true">⚙</span>
          {t('nav.settings')}
        </NavLink>
      </header>
      <main className={styles.main}>
        {guide}
        <div data-tour-highlight={highlight === 'accountsCatalog' || highlight === 'monthClosing' || undefined}>
          <Outlet />
        </div>
      </main>
      <nav className={`${styles.nav}${quickExpense ? ` ${styles.withAction}` : ''}`} aria-label={t('nav.dashboard')}>
        {links.slice(0, 2).map(renderLink)}
        {quickExpense}
        {links.slice(2).map(renderLink)}
      </nav>
    </div>
  )
}
