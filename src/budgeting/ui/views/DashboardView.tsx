import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { Dashboard } from '../../application/GetDashboard'
import { formatMoney, formatMonth } from '../../../shared/ui/i18n/formatters'
import { useCurrentLocale } from '../../../shared/ui/routing/useLocalizedNav'
import { localizedPath } from '../../../shared/ui/routing/routes'
import styles from './DashboardView.module.css'

type DashboardState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; dashboard: Dashboard | null }

interface DashboardViewProps {
  state: DashboardState
  initializing: boolean
  initializationFailed: boolean
  demoFailed: boolean
  canStartDemo: boolean
  onInitialize(residualName: string, savingsName: string): Promise<void>
  onStartDemo(): Promise<void>
  onSelectPeriod(periodKey: string): void
  onRetry(): void
}

export function DashboardView({ state, initializing, initializationFailed, demoFailed, canStartDemo, onInitialize, onStartDemo, onSelectPeriod, onRetry }: DashboardViewProps) {
  const { t } = useTranslation('budgeting')
  const { t: common } = useTranslation('common')
  const locale = useCurrentLocale()

  if (state.status === 'loading') {
    return <p role="status">{t('dashboard.loading')}</p>
  }
  if (state.status === 'error') {
    return <div role="alert"><p>{t('dashboard.error')}</p><button type="button" onClick={onRetry}>{t('dashboard.retry')}</button></div>
  }
  if (!state.dashboard) {
    return (
      <section className={styles.dashboard}>
        <h1>{t('dashboard.title')}</h1>
        <p>{t('dashboard.empty')}</p>
        <p>{t('dashboard.initialDescription')}</p>
        {initializationFailed && <p className={styles.warning} role="alert">{t('dashboard.initialError')}</p>}
        <button
          className={styles.startButton}
          type="button"
          disabled={initializing}
          onClick={() => { void onInitialize(t('dashboard.residualName'), t('dashboard.savingsName')) }}
        >
          {initializing ? t('dashboard.initializing') : t('dashboard.start')}
        </button>
        {canStartDemo && <>
          <p>{common('demo.description')}</p>
          {demoFailed && <p className={styles.warning} role="alert">{common('demo.startError')}</p>}
          <button className={styles.demoButton} type="button" disabled={initializing} onClick={() => { void onStartDemo() }}>
            {common('demo.start')}
          </button>
        </>}
      </section>
    )
  }

  const { dashboard } = state
  const money = (cents: number) => formatMoney(cents, locale)
  const percent = new Intl.NumberFormat(locale, { style: 'unit', unit: 'percent', maximumFractionDigits: 0 })
  const index = dashboard.periods.findIndex((period) => period.equals(dashboard.period))
  const older = dashboard.periods[index + 1]
  const newer = index > 0 ? dashboard.periods[index - 1] : undefined

  return (
    <section className={styles.dashboard}>
      <h1 className={styles.srOnly}>{t('dashboard.title')}</h1>
      <div className={styles.toolbar}>
        <button type="button" className={styles.step} disabled={!older} aria-label={t('dashboard.previousMonth')}
          onClick={() => { if (older) onSelectPeriod(older.toKey()) }}>‹</button>
        <label className={styles.periodSelector}>
          <span className={styles.srOnly}>{t('dashboard.selectPeriod')}</span>
          <select value={dashboard.period.toKey()} onChange={(event) => onSelectPeriod(event.currentTarget.value)}>
            {dashboard.periods.map((period) => <option key={period.toKey()} value={period.toKey()}>{formatMonth(period.year, period.month, locale)}</option>)}
          </select>
        </label>
        <button type="button" className={styles.step} disabled={!newer} aria-label={t('dashboard.nextMonth')}
          onClick={() => { if (newer) onSelectPeriod(newer.toKey()) }}>›</button>
        {!dashboard.isHistorical && <Link className={styles.closeMonth} to={localizedPath(locale, 'monthClosing')}>{t('dashboard.closeMonth')}</Link>}
      </div>
      {dashboard.isHistorical && <p className={styles.historical}>{t('dashboard.historical')}</p>}
      {dashboard.overAllocated && <p className={styles.warning} role="alert">{t('dashboard.overAllocated')}</p>}
      <div className={styles.hero}>
        <div className={styles.heroTop}>
          <div className={styles.available}>
            <span>{dashboard.isHistorical ? t('dashboard.closedResult') : t('dashboard.available')}</span>
            <strong className={dashboard.available.isNegative() ? styles.negative : undefined}>{money(dashboard.available.cents)}</strong>
            <p>{dashboard.usedProgress === null
              ? t('dashboard.ofInitialOnly', { initial: money(dashboard.initialAvailable.cents) })
              : t('dashboard.ofInitial', { initial: money(dashboard.initialAvailable.cents), percent: percent.format(dashboard.usedProgress) })}</p>
          </div>
          {dashboard.bankBalance !== null && (
            <section className={styles.bank} aria-labelledby="bank-balance-title">
              <h2 id="bank-balance-title">{t('dashboard.bankShort')}</h2>
              <strong className={dashboard.bankBalance.isNegative() ? styles.negative : undefined}>{money(dashboard.bankBalance.cents)}</strong>
            </section>
          )}
        </div>
        {dashboard.usedProgress !== null && (
          <progress className={`${styles.bar} ${styles.totalBar}`} max={100} value={dashboard.usedProgress} aria-label={t('dashboard.usedLabel')} />
        )}
        <dl className={styles.metrics}>
          <div><dt>{t('dashboard.income')}</dt><dd className={styles.income}>{money(dashboard.income.cents)}</dd></div>
          <div><dt>{t('dashboard.paid')}</dt><dd>{money(dashboard.paid.cents)}</dd></div>
          <div><dt>{t('dashboard.pending')}</dt><dd className={styles.pending}>{money(dashboard.pending.cents)}</dd></div>
        </dl>
        <p className={styles.note}>{dashboard.bankBalance === null ? t('dashboard.historicalBankUnavailable') : `${t('dashboard.bankBalance')}. ${t('dashboard.bankExplanation')}`}</p>
      </div>
      {dashboard.accounts.some((account) => account.balance.isNegative()) && (
        <p className={styles.warning} role="alert">{t('dashboard.negativeBalance')}</p>
      )}
      <section className={styles.accountsSection} aria-labelledby="accounts-title">
        <div className={styles.sectionHeading}>
          <h2 id="accounts-title">{t('dashboard.accountsCount', { count: dashboard.accounts.length })}</h2>
          {!dashboard.isHistorical && <Link className={styles.manageLink} to={localizedPath(locale, 'accountsCatalog')}>{t('dashboard.manageShort')}</Link>}
        </div>
        <ul className={styles.accounts}>
          {dashboard.accounts.map((account) => {
            const negative = account.balance.isNegative()
            const tone = negative ? styles.overLimit : account.progress !== null && account.progress >= 85 ? styles.nearLimit : undefined
            const spent = { spent: money(account.spent.cents), allocated: money(account.allocated.cents) }
            return (
              <li className={styles.account} key={account.id}>
                <div className={styles.accountMain}>
                  <span className={styles.accountName}>
                    {account.name}{account.isArchived ? ` (${t('dashboard.archived')})` : ''}
                    {account.isResidual && <span className={styles.badge}>{t('dashboard.auto')}</span>}
                  </span>
                  <div className={styles.accountMeta}>
                    {account.progress === null
                      ? <><span className={`${styles.bar} ${styles.emptyBar}`} aria-hidden="true" /><span className={styles.srOnly}>{t('dashboard.noProgress')}</span></>
                      : <progress className={`${styles.bar} ${tone ?? ''}`} max={100} value={account.progress}
                          aria-label={t('dashboard.progressLabel', { account: account.name })}
                          aria-valuetext={t('dashboard.spentOfBudget', spent)} />}
                    <span className={styles.spending}>{t('dashboard.spentShort', spent)}</span>
                  </div>
                </div>
                <strong className={`${styles.accountBalance} ${negative ? styles.negative : ''}`}>
                  <span className={styles.srOnly}>{t('dashboard.accountAvailable')}: </span>{money(account.balance.cents)}
                </strong>
                {negative && <span className={styles.srOnly}>{t('dashboard.accountOverBudget')}</span>}
              </li>
            )
          })}
        </ul>
      </section>
    </section>
  )
}

