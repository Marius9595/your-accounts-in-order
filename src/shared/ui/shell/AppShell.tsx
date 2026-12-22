import { useEffect, type ReactNode } from 'react'
import { NavLink, Outlet, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { localizedPath } from '../routing/routes'
import type { Locale } from '../i18n/i18n'
import styles from './AppShell.module.css'

export function AppShell({ quickExpense }: { quickExpense?: ReactNode }) {
  const { t, i18n } = useTranslation('common')
  const { lang } = useParams<{ lang: string }>()
  const locale: Locale = lang === 'en' ? 'en' : 'es'

  useEffect(() => {
    document.documentElement.lang = locale
    void i18n.changeLanguage(locale)
  }, [i18n, locale])

  const links = [
    ['dashboard', 'nav.dashboard'],
    ['commitments', 'nav.commitments'],
    ['expenses', 'nav.expenses'],
    ['analytics', 'nav.analytics'],
    ['settings', 'nav.settings'],
  ] as const

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <span className={styles.brand}>{t('appName')}</span>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
      <nav className={styles.nav} aria-label={t('nav.dashboard')}>
        {links.map(([routeId, label]) => (
          <NavLink
            key={routeId}
            to={localizedPath(locale, routeId)}
            className={({ isActive }) => `${styles.link}${isActive ? ` ${styles.active}` : ''}`}
          >
            {t(label)}
          </NavLink>
        ))}
      </nav>
      {quickExpense}
    </div>
  )
}
