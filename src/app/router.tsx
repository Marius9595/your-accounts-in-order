import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, createBrowserRouter } from 'react-router-dom'
import i18n, { type Locale } from '../shared/ui/i18n/i18n'
import { localizedPath, routeSlugs } from '../shared/ui/routing/routes'
import { AppShell } from '../shared/ui/shell/AppShell'
import { SettingsPage } from './SettingsPage'
import { DashboardPage } from './DashboardPage'
import { CommitmentsPage } from './CommitmentsPage'
import { AccountsCatalogPage } from './AccountsCatalogPage'
import { MonthClosingPage } from './MonthClosingPage'
import { ExpensesLedgerPage } from './ExpensesLedgerPage'
import { QuickExpense } from './QuickExpense'
import { useDemoSession } from './AppServicesProvider'
import { DemoExperience } from './DemoExperience'

const AnalyticsPage = lazy(() => import('./AnalyticsPage').then((module) => ({ default: module.AnalyticsPage })))

function AnalyticsRoute() {
  const { t } = useTranslation('analytics')
  return <Suspense fallback={<p role="status">{t('loading')}</p>}><AnalyticsPage /></Suspense>
}

function LanguageLayout() {
  const demo = useDemoSession()
  return demo.name === null ? <AppShell quickExpense={<QuickExpense />} /> : <DemoExperience />
}

export function detectInitialLocale(): Locale {
  const stored = localStorage.getItem('locale')
  if (stored === 'es' || stored === 'en') return stored
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en'
}

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to={localizedPath(detectInitialLocale(), 'dashboard')} replace /> },
  {
    path: '/:lang',
    element: <LanguageLayout />,
    children: [
      { path: routeSlugs.dashboard.es, element: <DashboardPage /> },
      { path: routeSlugs.dashboard.en, element: <DashboardPage /> },
      { path: routeSlugs.commitments.es, element: <CommitmentsPage /> },
      { path: routeSlugs.commitments.en, element: <CommitmentsPage /> },
      { path: routeSlugs.accountsCatalog.es, element: <AccountsCatalogPage /> },
      { path: routeSlugs.accountsCatalog.en, element: <AccountsCatalogPage /> },
      { path: routeSlugs.monthClosing.es, element: <MonthClosingPage /> },
      { path: routeSlugs.monthClosing.en, element: <MonthClosingPage /> },
      { path: routeSlugs.expenses.es, element: <ExpensesLedgerPage /> },
      { path: routeSlugs.expenses.en, element: <ExpensesLedgerPage /> },
      { path: routeSlugs.analytics.es, element: <AnalyticsRoute /> },
      { path: routeSlugs.analytics.en, element: <AnalyticsRoute /> },
      { path: routeSlugs.settings.es, element: <SettingsPage /> },
      { path: routeSlugs.settings.en, element: <SettingsPage /> },
      { path: '*', element: <Navigate to={localizedPath(i18n.language === 'en' ? 'en' : 'es', 'dashboard')} replace /> },
    ],
  },
  { path: '*', element: <Navigate to={localizedPath(detectInitialLocale(), 'dashboard')} replace /> },
])
