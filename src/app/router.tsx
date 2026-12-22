import { Navigate, createBrowserRouter } from 'react-router-dom'
import i18n, { type Locale } from '../shared/ui/i18n/i18n'
import { localizedPath, routeSlugs } from '../shared/ui/routing/routes'
import { AppShell } from '../shared/ui/shell/AppShell'
import { SettingsView } from '../shared/ui/shell/SettingsView'
import { DashboardView } from '../budgeting/ui/views/DashboardView'
import { CommitmentsView } from '../budgeting/ui/views/CommitmentsView'
import { AccountsCatalogView } from '../budgeting/ui/views/AccountsCatalogView'
import { MonthClosingView } from '../budgeting/ui/views/MonthClosingView'
import { ExpensesLedgerView } from '../expenses/ui/views/ExpensesLedgerView'
import { AnalyticsView } from '../analytics/ui/views/AnalyticsView'

function LanguageLayout() {
  return <AppShell />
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
      { path: routeSlugs.dashboard.es, element: <DashboardView /> },
      { path: routeSlugs.dashboard.en, element: <DashboardView /> },
      { path: routeSlugs.commitments.es, element: <CommitmentsView /> },
      { path: routeSlugs.commitments.en, element: <CommitmentsView /> },
      { path: routeSlugs.accountsCatalog.es, element: <AccountsCatalogView /> },
      { path: routeSlugs.accountsCatalog.en, element: <AccountsCatalogView /> },
      { path: routeSlugs.monthClosing.es, element: <MonthClosingView /> },
      { path: routeSlugs.monthClosing.en, element: <MonthClosingView /> },
      { path: routeSlugs.expenses.es, element: <ExpensesLedgerView /> },
      { path: routeSlugs.expenses.en, element: <ExpensesLedgerView /> },
      { path: routeSlugs.analytics.es, element: <AnalyticsView /> },
      { path: routeSlugs.analytics.en, element: <AnalyticsView /> },
      { path: routeSlugs.settings.es, element: <SettingsView /> },
      { path: routeSlugs.settings.en, element: <SettingsView /> },
      { path: '*', element: <Navigate to={localizedPath(i18n.language === 'en' ? 'en' : 'es', 'dashboard')} replace /> },
    ],
  },
  { path: '*', element: <Navigate to={localizedPath(detectInitialLocale(), 'dashboard')} replace /> },
])
