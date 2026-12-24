import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocalizedNav } from '../routing/useLocalizedNav'
import type { Locale } from '../i18n/i18n'
import styles from './SettingsView.module.css'

type Theme = 'system' | 'light' | 'dark'

const changelogUrl = 'https://github.com/Marius9595/your-accounts-in-order/blob/main/CHANGELOG.md'

function initialTheme(): { value: Theme; storageError: boolean } {
  try {
    const saved = localStorage.getItem('theme')
    if (saved === null || saved === 'system') return { value: 'system', storageError: false }
    if (saved === 'light' || saved === 'dark') return { value: saved, storageError: false }
    console.error('Invalid saved theme preference')
    return { value: 'system', storageError: true }
  } catch (error: unknown) {
    console.error('Unable to load theme preference', error)
    return { value: 'system', storageError: true }
  }
}

export function SettingsView() {
  const { t } = useTranslation('common')
  const { locale, changeLocale } = useLocalizedNav()
  const [theme, setTheme] = useState(initialTheme)

  function selectLocale(nextLocale: Locale) {
    void changeLocale(nextLocale)
  }

  function selectTheme(nextTheme: Theme) {
    let storageError = false
    try {
      localStorage.setItem('theme', nextTheme)
    } catch (error: unknown) {
      console.error('Unable to save theme preference', error)
      storageError = true
    }
    if (nextTheme === 'system') {
      document.documentElement.removeAttribute('data-theme')
    } else {
      document.documentElement.dataset.theme = nextTheme
    }
    setTheme({ value: nextTheme, storageError })
  }

  return (
    <section className={styles.settings}>
      <h1>{t('nav.settings')}</h1>
      <label>
        {t('settings.language')}
        <select value={locale} onChange={(event) => selectLocale(event.target.value as Locale)}>
          <option value="es">Español</option>
          <option value="en">English</option>
        </select>
      </label>
      <label>
        {t('settings.theme')}
        <select value={theme.value} onChange={(event) => {
          const value = event.currentTarget.value
          if (value === 'system' || value === 'light' || value === 'dark') selectTheme(value)
        }}>
          <option value="system">{t('settings.system')}</option>
          <option value="light">{t('settings.light')}</option>
          <option value="dark">{t('settings.dark')}</option>
        </select>
      </label>
      {theme.storageError && <p role="alert">{t('settings.themeError')}</p>}
      <p>
        {t('settings.version', { version: __APP_VERSION__ })}
        {' · '}
        <a href={changelogUrl} target="_blank" rel="noreferrer">{t('settings.changelog')}</a>
      </p>
    </section>
  )
}
