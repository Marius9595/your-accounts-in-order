import { useTranslation } from 'react-i18next'
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import type { Calibration } from '../../application/GetAccountCalibration'
import type { LiquidityProjection } from '../../application/GetLiquidityRadar'
import type { BurnRate } from '../../application/GetBurnRate'
import type { HistoryWindow } from '../../domain/HistoricalMonths'
import { formatMoney, formatMonth } from '../../../shared/ui/i18n/formatters'
import styles from './AnalyticsView.module.css'

export function CalibrationSection({ calibration, window, locale }: { calibration: Calibration | null; window: HistoryWindow; locale: string }) {
  const { t } = useTranslation('analytics')

  return (
    <section className={styles.card} aria-labelledby="calibration-title">
      <h2 id="calibration-title">{t('calibration.title')}</h2>
      <p className={styles.description}>{t('calibration.description')}</p>
      {calibration === null ? <p>{t('savings.noBudget')}</p> : (
        <>
          <div className={styles.legend} aria-hidden="true">
            <span><i className={styles.allocatedSwatch} />{t('calibration.allocated')}</span>
            <span><i className={styles.averageSwatch} />{t('calibration.average')}</span>
          </div>
          <div className={styles.chart} style={{ height: Math.max(180, calibration.accounts.length * 52) }} aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={calibration.accounts.map((account) => ({
                name: account.name, allocated: account.allocated.cents, average: account.averageSpent?.cents ?? null,
              }))} accessibilityLayer={false} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="var(--line)" horizontal={false} />
                <XAxis type="number" tickFormatter={(value: number) => formatMoney(value, locale)} tick={{ fill: 'var(--muted)', fontSize: 10 }} />
                <YAxis type="category" dataKey="name" width={80} tick={{ fill: 'var(--muted)', fontSize: 10 }} />
                <ReferenceLine x={0} stroke="var(--ink)" />
                <Bar dataKey="allocated" fill="var(--sage)" />
                <Bar dataKey="average" fill="var(--brass)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className={styles.tableWrapper}>
            <table className={`${styles.table} ${styles.stackedTable}`} role="table">
              <caption>{t('calibration.caption')}</caption>
              <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">{t('calibration.account')}</th><th scope="col" role="columnheader">{t('calibration.allocated')}</th><th scope="col" role="columnheader">{t('calibration.average')}</th><th scope="col" role="columnheader">{t('calibration.observed')}</th></tr></thead>
              <tbody role="rowgroup">
                {calibration.accounts.map((account) => (
                  <tr key={account.id} role="row">
                    <th scope="row" role="rowheader">{account.name}</th>
                    <td role="cell"><span className={styles.mobileLabel} aria-hidden="true">{t('calibration.allocated')}</span><span>{formatMoney(account.allocated.cents, locale)}</span></td>
                    <td role="cell"><span className={styles.mobileLabel} aria-hidden="true">{t('calibration.average')}</span><span>{account.averageSpent === null ? t('savings.noRate') : formatMoney(account.averageSpent.cents, locale)}</span></td>
                    <td role="cell"><span className={styles.mobileLabel} aria-hidden="true">{t('calibration.observed')}</span><span>{t('calibration.monthCount', { observed: account.monthsObserved, window })}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={styles.description}>{t('calibration.historyNote')}</p>
        </>
      )}
    </section>
  )
}

export function LiquiditySection({ liquidity, locale }: { liquidity: LiquidityProjection | null; locale: string }) {
  const { t } = useTranslation('analytics')

  return (
    <section className={styles.card} aria-labelledby="liquidity-title">
      <h2 id="liquidity-title">{t('liquidity.title')}</h2>
      <p className={styles.description}>{t('liquidity.description')}</p>
      {liquidity === null ? <p>{t('savings.noBudget')}</p> : (
        <>
          <p>{t('liquidity.current', { amount: formatMoney(liquidity.currentDisposable.cents, locale) })}</p>
          {liquidity.events.length === 0 ? <p>{t('liquidity.empty')}</p> : (
            <>
              <div className={styles.chart} aria-hidden="true">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={liquidity.events.map((event) => ({
                    period: event.period.toKey(), projected: event.projectedDisposable.cents,
                  }))} accessibilityLayer={false} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                    <CartesianGrid stroke="var(--line)" vertical={false} />
                    <XAxis dataKey="period" tick={{ fill: 'var(--muted)', fontSize: 11 }} minTickGap={20} />
                    <YAxis width={100} tickFormatter={(value: number) => formatMoney(value, locale)} tick={{ fill: 'var(--muted)', fontSize: 11 }} />
                    <ReferenceLine y={0} stroke="var(--ink)" />
                    <Bar dataKey="projected" fill="var(--sage)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className={styles.tableWrapper}>
                <table className={`${styles.table} ${styles.stackedTable}`} role="table">
                  <caption>{t('liquidity.caption')}</caption>
                  <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">{t('savings.month')}</th><th scope="col" role="columnheader">{t('liquidity.released')}</th><th scope="col" role="columnheader">{t('liquidity.projected')}</th><th scope="col" role="columnheader">{t('liquidity.obligations')}</th></tr></thead>
                  <tbody role="rowgroup">
                    {liquidity.events.map((event) => (
                      <tr key={event.period.toKey()} role="row">
                        <th scope="row" role="rowheader">{formatMonth(event.period.year, event.period.month, locale)}</th>
                        <td role="cell"><span className={styles.mobileLabel} aria-hidden="true">{t('liquidity.released')}</span><span>{formatMoney(event.released.cents, locale)}</span></td>
                        <td role="cell"><span className={styles.mobileLabel} aria-hidden="true">{t('liquidity.projected')}</span><span>{formatMoney(event.projectedDisposable.cents, locale)}</span></td>
                        <td role="cell"><span className={styles.mobileLabel} aria-hidden="true">{t('liquidity.obligations')}</span><ul className={styles.obligations}>{event.obligations.map((obligation) => (
                          <li key={obligation.id}>{obligation.name}: {formatMoney(obligation.monthlyAmount.cents, locale)}</li>
                        ))}</ul></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </section>
  )
}

export function BurnRateSection({ burnRate, locale }: { burnRate: BurnRate | null; locale: string }) {
  const { t } = useTranslation('analytics')
  const percent = new Intl.NumberFormat(locale, { style: 'unit', unit: 'percent', maximumFractionDigits: 2 })

  return (
    <section className={styles.card} aria-labelledby="burn-rate-title">
      <h2 id="burn-rate-title">{t('burnRate.title')}</h2>
      <p className={styles.description}>{t('burnRate.description')}</p>
      {burnRate === null ? <p>{t('savings.noBudget')}</p>
        : burnRate.status === 'periodMismatch'
          ? <p>{t('burnRate.mismatch', {
              budget: formatMonth(burnRate.period.year, burnRate.period.month, locale),
              calendar: formatMonth(burnRate.calendarPeriod.year, burnRate.calendarPeriod.month, locale),
            })}</p>
          : <>
              <p>{t('burnRate.day', { day: burnRate.day })}</p>
              <p className={styles.description}>{t('burnRate.spent', {
                spent: formatMoney(burnRate.current.spent.cents, locale),
                budget: formatMoney(burnRate.current.initialBudget.cents, locale),
              })}</p>
              {(burnRate.current.status === 'available' || burnRate.historical.averagePercentage !== null) && (
                <div className={styles.chart} aria-hidden="true">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[
                      { name: t('burnRate.current'), value: burnRate.current.status === 'available' ? burnRate.current.percentage : null },
                      { name: t('burnRate.average'), value: burnRate.historical.averagePercentage },
                    ]} accessibilityLayer={false} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                      <CartesianGrid stroke="var(--line)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fill: 'var(--muted)', fontSize: 11 }} />
                      <YAxis width={70} tickFormatter={(value: number) => percent.format(value)} tick={{ fill: 'var(--muted)', fontSize: 11 }} />
                      <Bar dataKey="value" fill="var(--sage)" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
              <dl className={styles.rateValues}>
                <div><dt>{t('burnRate.current')}</dt><dd>{burnRate.current.status === 'available' ? percent.format(burnRate.current.percentage) : t('burnRate.nonPositive')}</dd></div>
                <div><dt>{t('burnRate.average')}</dt><dd>{burnRate.historical.averagePercentage === null ? t('burnRate.noHistory') : percent.format(burnRate.historical.averagePercentage)}</dd></div>
              </dl>
              <p className={styles.description}>{t('burnRate.months', {
                observed: burnRate.historical.monthsObserved, excluded: burnRate.historical.monthsExcluded, window: burnRate.window,
              })}</p>
            </>}
    </section>
  )
}
