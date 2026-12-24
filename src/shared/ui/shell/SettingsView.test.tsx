import { createInstance } from 'i18next'
import { I18nextProvider, initReactI18next } from 'react-i18next'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import es from '../locales/es.json'
import { SettingsView } from './SettingsView'

async function render() {
  const i18n = createInstance()
  await i18n.use(initReactI18next).init({ lng: 'es', resources: { es: { common: es } } })

  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={['/es/ajustes']}>
        <Routes><Route path="/:lang/ajustes" element={<SettingsView />} /></Routes>
      </MemoryRouter>
    </I18nextProvider>,
  )
}

describe('SettingsView theme', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('selects the previously saved theme', async () => {
    vi.stubGlobal('localStorage', { getItem: () => 'dark' })

    const html = await render()

    expect(html).toContain('<option value="dark" selected="">Oscuro</option>')
  })

  it('reports storage errors instead of claiming the theme is saved', async () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('Storage unavailable') } })
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    const html = await render()

    expect(html).toContain(es.settings.themeError)
    expect(html).toContain('role="alert"')
    expect(log).toHaveBeenCalled()
  })
})

describe('SettingsView version', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows the app version with a link to the changelog', async () => {
    vi.stubGlobal('localStorage', { getItem: () => null })

    const html = await render()

    expect(html).toContain(`Versión ${__APP_VERSION__}`)
    expect(html).toContain('href="https://github.com/Marius9595/your-accounts-in-order/blob/main/CHANGELOG.md"')
  })
})
