import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocalizedNav } from '../routing/useLocalizedNav'
import type { Locale } from '../i18n/i18n'

export function SettingsView() {
  const { t } = useTranslation('common')
  const { locale, changeLocale } = useLocalizedNav()
  const [theme, setTheme] = useState<'system' | 'light' | 'dark'>('system')

  function selectLocale(nextLocale: Locale) {
    void changeLocale(nextLocale)
  }

  function selectTheme(nextTheme: 'system' | 'light' | 'dark') {
    setTheme(nextTheme)
    if (nextTheme === 'system') {
      document.documentElement.removeAttribute('data-theme')
    } else {
      document.documentElement.dataset.theme = nextTheme
    }
  }

  return (
    <section>
      <h1>{t('nav.settings')}</h1>
      <label>
        <select value={locale} onChange={(event) => selectLocale(event.target.value as Locale)}>
          <option value="es">Español</option>
          <option value="en">English</option>
        </select>
      </label>
      <label>
        <select value={theme} onChange={(event) => selectTheme(event.target.value as 'system' | 'light' | 'dark')}>
          <option value="system">{t('settings.system')}</option>
          <option value="light">{t('settings.light')}</option>
          <option value="dark">{t('settings.dark')}</option>
        </select>
      </label>
    </section>
  )
}
