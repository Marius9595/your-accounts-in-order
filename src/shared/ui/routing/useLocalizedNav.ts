import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import i18n, { type Locale } from '../i18n/i18n'
import { localizedPath, routeSlugs, type RouteId } from './routes'

export function useCurrentLocale(): Locale {
  const { lang } = useParams<{ lang: string }>()
  return lang === 'en' ? 'en' : 'es'
}

export function useLocalizedNav() {
  const navigate = useNavigate()
  const locale = useCurrentLocale()
  const { i18n: reactI18n } = useTranslation()

  function navigateTo(routeId: RouteId) {
    navigate(localizedPath(locale, routeId))
  }

  async function changeLocale(nextLocale: Locale) {
    const currentPath = window.location.pathname
    const segments = currentPath.split('/').filter(Boolean)
    const currentSlug = segments.slice(1).join('/')
    let routeId: RouteId | undefined

    for (const [id, slugs] of Object.entries(routeSlugs)) {
      if (slugs.es === currentSlug || slugs.en === currentSlug) {
        routeId = id as RouteId
        break
      }
    }

    await i18n.changeLanguage(nextLocale)
    await reactI18n.changeLanguage(nextLocale)
    document.documentElement.lang = nextLocale
    navigate(routeId ? localizedPath(nextLocale, routeId) : `/${nextLocale}`)
  }

  return { locale, navigateTo, changeLocale }
}
