import { useTranslation } from 'react-i18next'
import { Bar, BarChart, Cell, LabelList, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import type { SavingsMonth } from '../../domain/SurplusEvolution'
import type { HistoryWindow } from '../../domain/HistoricalMonths'
import type { Calibration } from '../../application/GetAccountCalibration'
import type { LiquidityProjection } from '../../application/GetLiquidityRadar'
import type { BurnRate } from '../../application/GetBurnRate'
import { formatMoney, formatMonth } from '../../../shared/ui/i18n/formatters'
import { useCurrentLocale } from '../../../shared/ui/routing/useLocalizedNav'
import styles from './AnalyticsView.module.css'
import { BurnRateSection, CalibrationSection, LiquiditySection } from './AnalyticsSections'

export type AnalyticsState =
  | { status: 'loading' }
  | { status: 'error' }
  | {
      status: 'ready'
      savings: readonly SavingsMonth[] | null
      calibration: Calibration | null
      liquidity: LiquidityProjection | null
      burnRate: BurnRate | null
    }

interface AnalyticsViewProps {
  state: AnalyticsState
  window: HistoryWindow
  onWindowChange(window: HistoryWindow): void
  onRetry(): void
}

export function AnalyticsView({ state, window, onWindowChange, onRetry }: AnalyticsViewProps) {
  const { t } = useTranslation('analytics')
  const locale = useCurrentLocale()

  return (
    <section className={styles.analytics}>
      <h1 className={styles.srOnly}>{t('title')}</h1>
      <label className={styles.windowSelector}>
        {t('window.label')}
        <select value={window} onChange={(event) => {
          const value = event.currentTarget.value
          if (value === '3') onWindowChange(3)
          if (value === '6') onWindowChange(6)
          if (value === '12') onWindowChange(12)
        }}>
          <option value="3">{t('window.months', { count: 3 })}</option>
          <option value="6">{t('window.months', { count: 6 })}</option>
          <option value="12">{t('window.months', { count: 12 })}</option>
        </select>
      </label>
      {state.status === 'loading' && <p role="status">{t('loading')}</p>}
      {state.status === 'error' && (
        <div role="alert">
          <p>{t('error')}</p>
          <button className={styles.retry} type="button" onClick={onRetry}>{t('retry')}</button>
        </div>
      )}
      {state.status === 'ready' && (<>
        <section className={styles.card} aria-labelledby="savings-title">
          <h2 id="savings-title">{t('savings.title')}</h2>
          <p className={styles.description}>{t('savings.description')}</p>
          {state.savings === null
            ? <p>{t('savings.noBudget')}</p>
            : state.savings.length === 0
              ? <p>{t('savings.empty')}</p>
              : <SavingsHistory months={state.savings} locale={locale} />}
        </section>
        <BurnRateSection burnRate={state.burnRate} locale={locale} />
        <CalibrationSection calibration={state.calibration} window={window} locale={locale} />
        <LiquiditySection liquidity={state.liquidity} locale={locale} />
      </>)}
    </section>
  )
}

function SavingsHistory({ months, locale }: { months: readonly SavingsMonth[]; locale: string }) {
  const { t } = useTranslation('analytics')
  const chartData = months.map((month) => ({
    period: formatMonth(month.period.year, month.period.month, locale, 'short'),
    surplus: month.surplus.cents,
  }))
  const percent = new Intl.NumberFormat(locale, { style: 'unit', unit: 'percent', maximumFractionDigits: 2 })

  return (
    <>
      <div className={`${styles.chart} ${styles.savingsChart}`} aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} accessibilityLayer={false} margin={{ top: 28, right: 4, bottom: 0, left: 4 }}>
            <XAxis dataKey="period" axisLine={{ stroke: 'var(--line)' }} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 12, fontWeight: 700 }} minTickGap={8} />
            <YAxis hide />
            <ReferenceLine y={0} stroke="var(--line)" />
            <Bar dataKey="surplus" radius={[8, 8, 0, 0]} maxBarSize={64}>
              {chartData.map((entry, index) => (
                <Cell key={entry.period} className={index === chartData.length - 1 ? styles.barStrong : styles.barMuted} />
              ))}
              <LabelList dataKey="surplus" position="top" fill="var(--ink)" className={styles.barLabel} formatter={(value) => typeof value === 'number' ? formatMoney(value, locale) : ''} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className={styles.details}>
        <summary>{t('savings.tableCaption')}</summary>
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <caption className={styles.srOnly}>{t('savings.tableCaption')}</caption>
            <thead>
              <tr><th scope="col">{t('savings.month')}</th><th scope="col">{t('savings.surplus')}</th><th scope="col">{t('savings.rate')}</th></tr>
            </thead>
            <tbody>
              {months.map((month) => (
                <tr key={month.period.toKey()}>
                  <th scope="row">{formatMonth(month.period.year, month.period.month, locale)}</th>
                  <td>{formatMoney(month.surplus.cents, locale)}</td>
                  <td>{month.savingsRate === null ? t('savings.noRate') : percent.format(month.savingsRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={styles.description}>{t('savings.rateExplanation')}</p>
      </details>
    </>
  )
}