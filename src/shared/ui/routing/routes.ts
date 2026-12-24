import type { Locale } from '../i18n/i18n'

export type RouteId =
  | 'dashboard'
  | 'commitments'
  | 'accountsCatalog'
  | 'monthClosing'
  | 'expenses'
  | 'analytics'
  | 'settings'

export const routeSlugs: Record<RouteId, Record<Locale, string>> = {
  dashboard: { es: 'cuentas', en: 'accounts' },
  commitments: { es: 'fijos', en: 'commitments' },
  accountsCatalog: { es: 'cuentas/gestion', en: 'accounts/manage' },
  monthClosing: { es: 'cierre', en: 'closing' },
  expenses: { es: 'gastos', en: 'expenses' },
  analytics: { es: 'analisis', en: 'analytics' },
  settings: { es: 'ajustes', en: 'settings' },
}

export function localizedPath(locale: Locale, routeId: RouteId): string {
  return `/${locale}/${routeSlugs[routeId][locale]}`
}

export const restoreBackupHash = '#restore-backup'
