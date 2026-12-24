import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import type { Calibration } from '../../application/GetAccountCalibration'
import type { LiquidityProjection } from '../../application/GetLiquidityRadar'
import type { BurnRate } from '../../application/GetBurnRate'
import type { HistoryWindow } from '../../domain/HistoricalMonths'
import { formatMoney, formatMonth } from '../../../shared/ui/i18n/formatters'
import styles from './AnalyticsView.module.css'

function progressStyle(percentage: number): CSSProperties {
  return { '--value': percentage } as CSSProperties
}

export function CalibrationSection({ calibration, window, locale }: { calibration: Calibration | null; window: HistoryWindow; locale: string }) {
  const { t } = useTranslation('analytics')

  return (
    <section className={styles.card} aria-labelledby="calibration-title">
      <header className={styles.cardHeader}>
        <h2 id="calibration-title">{t('calibration.title')}</h2>
        <p className={styles.description}>{t('calibration.description')}</p>
      </header>
      {calibration === null ? <p>{t('savings.noBudget')}</p> : (
        <>
          <table className={styles.rowsTable} role="table">
            <caption className={styles.srOnly}>{t('calibration.caption')}</caption>
            <thead role="rowgroup" className={styles.srOnly}><tr role="row"><th scope="col" role="columnheader">{t('calibration.account')}</th><th scope="col" role="columnheader">{t('calibration.allocated')}</th><th scope="col" role="columnheader">{t('calibration.average')}</th><th scope="col" role="columnheader">{t('calibration.observed')}</th></tr></thead>
            <tbody role="rowgroup">
              {calibration.accounts.map((account) => (
                <tr key={account.id} role="row">
                  <th scope="row" role="rowheader">{account.name}</th>
                  <td role="cell"><span className={styles.rowLabel}>{t('calibration.allocated')}: </span><span>{formatMoney(account.allocated.cents, locale)}</span></td>
                  <td role="cell"><span className={styles.rowLabel}>{t('calibration.average')}: </span><span>{account.averageSpent === null ? t('savings.noRate') : formatMoney(account.averageSpent.cents, locale)}</span></td>
                  <td role="cell"><span>{t('calibration.monthCount', { observed: account.monthsObserved, window })}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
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
      <header className={styles.cardHeader}>
        <h2 id="liquidity-title">{t('liquidity.title')}</h2>
        <p className={styles.description}>{t('liquidity.description')}</p>
      </header>
      {liquidity === null ? <p>{t('savings.noBudget')}</p> : (
        <>
          <p className={styles.current}>{t('liquidity.current', { amount: formatMoney(liquidity.currentDisposable.cents, locale) })}</p>
          {liquidity.events.length === 0 ? <p className={styles.description}>{t('liquidity.empty')}</p> : (
            <table className={styles.releaseTable} role="table">
              <caption className={styles.srOnly}>{t('liquidity.caption')}</caption>
              <thead role="rowgroup" className={styles.srOnly}><tr role="row"><th scope="col" role="columnheader">{t('savings.month')}</th><th scope="col" role="columnheader">{t('liquidity.released')}</th><th scope="col" role="columnheader">{t('liquidity.projected')}</th><th scope="col" role="columnheader">{t('liquidity.obligations')}</th></tr></thead>
              <tbody role="rowgroup">
                {liquidity.events.map((event) => (
                  <tr key={event.period.toKey()} role="row">
                    <th scope="row" role="rowheader">{formatMonth(event.period.year, event.period.month, locale)}</th>
                    <td role="cell" className={styles.released}><span className={styles.srOnly}>{t('liquidity.released')}: </span>+{formatMoney(event.released.cents, locale)}</td>
                    <td role="cell" className={styles.projected}><span>{t('liquidity.projected')}: </span><span>{formatMoney(event.projectedDisposable.cents, locale)}</span></td>
                    <td role="cell" className={styles.obligationsCell}><span className={styles.srOnly}>{t('liquidity.obligations')}: </span><ul className={styles.obligations}>{event.obligations.map((obligation) => (
                      <li key={obligation.id}>{obligation.name}: {formatMoney(obligation.monthlyAmount.cents, locale)}</li>
                    ))}</ul></td>
                  </tr>
                ))}
              </tbody>
            </table>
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
      <header className={styles.cardHeader}>
        <h2 id="burn-rate-title">{t('burnRate.title')}</h2>
        <p className={styles.description}>{t('burnRate.description')}</p>
      </header>
      {burnRate === null ? <p>{t('savings.noBudget')}</p>
        : burnRate.status === 'periodMismatch'
          ? <p>{t('burnRate.mismatch', {
              budget: formatMonth(burnRate.period.year, burnRate.period.month, locale),
              calendar: formatMonth(burnRate.calendarPeriod.year, burnRate.calendarPeriod.month, locale),
            })}</p>
          : <>
              <p className={styles.current}>{t('burnRate.day', { day: burnRate.day })}</p>
              <dl className={styles.rateValues}>
                <div data-kind="current">
                  <dt>{t('burnRate.current')}</dt>
                  <dd>{burnRate.current.status === 'available' ? percent.format(burnRate.current.percentage) : t('burnRate.nonPositive')}</dd>
                  {burnRate.current.status === 'available' && <span className={styles.progress} style={progressStyle(burnRate.current.percentage)} aria-hidden="true"><span /></span>}
                </div>
                <div data-kind="average">
                  <dt>{t('burnRate.average')}</dt>
                  <dd>{burnRate.historical.averagePercentage === null ? t('burnRate.noHistory') : percent.format(burnRate.historical.averagePercentage)}</dd>
                  {burnRate.historical.averagePercentage !== null && <span className={styles.progress} style={progressStyle(burnRate.historical.averagePercentage)} aria-hidden="true"><span /></span>}
                </div>
              </dl>
              <p className={styles.description}>{t('burnRate.spent', {
                spent: formatMoney(burnRate.current.spent.cents, locale),
                budget: formatMoney(burnRate.current.initialBudget.cents, locale),
              })}</p>
              <p className={styles.description}>{t('burnRate.months', {
                observed: burnRate.historical.monthsObserved, excluded: burnRate.historical.monthsExcluded, window: burnRate.window,
              })}</p>
            </>}
    </section>
  )
}