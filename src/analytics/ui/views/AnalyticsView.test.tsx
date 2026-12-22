import { createInstance } from 'i18next'
import { I18nextProvider, initReactI18next } from 'react-i18next'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { FiscalMonth } from '../../../shared/domain/FiscalMonth'
import { Money } from '../../../shared/domain/Money'
import en from '../locales/en.json'
import es from '../locales/es.json'
import { AnalyticsView, type AnalyticsState } from './AnalyticsView'

async function render(state: AnalyticsState, locale: 'es' | 'en' = 'es') {
  const i18n = createInstance()
  await i18n.use(initReactI18next).init({
    lng: locale,
    resources: { es: { analytics: es }, en: { analytics: en } },
    interpolation: { escapeValue: false },
  })

  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={[`/${locale}/history`]}>
        <Routes>
          <Route path="/:lang/history" element={<AnalyticsView state={state} onRetry={() => {}} />} />
        </Routes>
      </MemoryRouter>
    </I18nextProvider>,
  )
}

describe('AnalyticsView', () => {
  it('distinguishes a missing budget from a budget without closed months', async () => {
    const noBudget: AnalyticsState = { status: 'ready', savings: null }
    const noHistory: AnalyticsState = { status: 'ready', savings: [] }

    const withoutBudget = await render(noBudget)
    const withoutHistory = await render(noHistory)

    expect(withoutBudget).toContain(es.savings.noBudget)
    expect(withoutHistory).toContain(es.savings.empty)
  })

  it('shows deficits and unavailable rates in the accessible history table', async () => {
    const state: AnalyticsState = {
      status: 'ready',
      savings: [
        { period: FiscalMonth.of(2026, 11), income: Money.fromCents(1000), surplus: Money.fromCents(-500), savingsRate: -50 },
        { period: FiscalMonth.of(2026, 12), income: Money.zero(), surplus: Money.zero(), savingsRate: null },
      ],
    }

    const html = await render(state, 'en')

    expect(html).toContain(en.savings.tableCaption)
    expect(html).toContain('November 2026')
    expect(html).toContain('-€5.00')
    expect(html).toContain('-50%')
    expect(html).toContain(en.savings.noRate)
  })

  it('presents a retry action when loading fails', async () => {
    const state: AnalyticsState = { status: 'error' }

    const html = await render(state)

    expect(html).toContain(es.error)
    expect(html).toContain(es.retry)
    expect(html).toContain('role="alert"')
  })
})
