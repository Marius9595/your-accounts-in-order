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
          <Route path="/:lang/history" element={<AnalyticsView state={state} window={3} onWindowChange={() => {}} onRetry={() => {}} />} />
        </Routes>
      </MemoryRouter>
    </I18nextProvider>,
  )
}

describe('AnalyticsView', () => {
  it('distinguishes a missing budget from a budget without closed months', async () => {
    const noBudget: AnalyticsState = { status: 'ready', savings: null, calibration: null, liquidity: null, burnRate: null }
    const noHistory: AnalyticsState = { status: 'ready', savings: [], calibration: null, liquidity: null, burnRate: null }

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
      calibration: null,
      liquidity: null,
      burnRate: null,
    }

    const html = await render(state, 'en')

    expect(html).toContain(en.savings.tableCaption)
    expect(html).toContain('November 2026')
    expect(html).toContain('-€5.00')
    expect(html).toContain('-50%')
    expect(html).toContain(en.savings.noRate)
  })

  it('shows calibration, projected liquidity and spending pace without inventing missing averages', async () => {
    const current = FiscalMonth.of(2026, 12)
    const state: AnalyticsState = {
      status: 'ready',
      savings: [],
      calibration: {
        period: current, window: 3,
        accounts: [
          { id: 'food', name: 'Food', allocated: Money.fromCents(10000), averageSpent: Money.fromCents(7500), monthsObserved: 2 },
          { id: 'new', name: 'New', allocated: Money.fromCents(2500), averageSpent: null, monthsObserved: 0 },
        ],
      },
      liquidity: {
        period: current, currentDisposable: Money.fromCents(10000),
        events: [{
          period: FiscalMonth.of(2027, 2), released: Money.fromCents(5000), accumulated: Money.fromCents(5000),
          projectedDisposable: Money.fromCents(15000), obligations: [{ id: 'loan', name: 'Loan', monthlyAmount: Money.fromCents(5000) }],
        }],
      },
      burnRate: {
        status: 'ready', period: current, day: 15, window: 3,
        current: { status: 'available', spent: Money.fromCents(12000), initialBudget: Money.fromCents(10000), percentage: 120 },
        historical: { averagePercentage: 50, monthsObserved: 2, monthsExcluded: 1 },
      },
    }

    const html = await render(state, 'en')

    expect(html).toContain(en.calibration.caption)
    expect(html).toContain('€75.00')
    expect(html).toContain('2 of 3')
    expect(html).toContain(en.savings.noRate)
    expect(html).toContain('February 2027')
    expect(html).toContain('€150.00')
    expect(html).toContain('Loan')
    expect(html).toContain('120%')
    expect(html).toContain('50%')
    expect(html).toContain('Months used: 2 of 3. Excluded due to non-positive disposable income: 1.')
  })

  it('explains unavailable spending pace and an empty liquidity projection', async () => {
    const period = FiscalMonth.of(2026, 12)
    const state: AnalyticsState = {
      status: 'ready', savings: [], calibration: null,
      liquidity: { period, currentDisposable: Money.zero(), events: [] },
      burnRate: {
        status: 'ready', period, day: 1, window: 3,
        current: { status: 'nonPositiveBudget', spent: Money.zero(), initialBudget: Money.zero() },
        historical: { averagePercentage: null, monthsObserved: 0, monthsExcluded: 2 },
      },
    }

    const html = await render(state)

    expect(html).toContain(es.liquidity.empty)
    expect(html).toContain(es.burnRate.nonPositive)
    expect(html).toContain(es.burnRate.noHistory)
  })

  it('reports when the open budget does not match the calendar month', async () => {
    const state: AnalyticsState = {
      status: 'ready', savings: [], calibration: null, liquidity: null,
      burnRate: { status: 'periodMismatch', period: FiscalMonth.of(2026, 12), calendarPeriod: FiscalMonth.of(2027, 1), window: 3 },
    }

    const html = await render(state, 'en')

    expect(html).toContain('December 2026')
    expect(html).toContain('January 2027')
    expect(html).toContain('Spending pace cannot be compared.')
  })

  it('presents a retry action when loading fails', async () => {
    const state: AnalyticsState = { status: 'error' }

    const html = await render(state)

    expect(html).toContain(es.error)
    expect(html).toContain(es.retry)
    expect(html).toContain('role="alert"')
  })
})
