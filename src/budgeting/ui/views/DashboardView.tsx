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

  return (
    <section className={styles.dashboard}>
      <header>
        <h1>{t('dashboard.title')}</h1>
        <label className={styles.periodSelector}>
          {t('dashboard.selectPeriod')}
          <select value={dashboard.period.toKey()} onChange={(event) => onSelectPeriod(event.currentTarget.value)}>
            {dashboard.periods.map((period) => <option key={period.toKey()} value={period.toKey()}>{formatMonth(period.year, period.month, locale)}</option>)}
          </select>
        </label>
      </header>
      {dashboard.isHistorical && <p className={styles.historical}>{t('dashboard.historical')}</p>}
      {dashboard.overAllocated && <p className={styles.warning} role="alert">{t('dashboard.overAllocated')}</p>}
      <div className={styles.hero}>
        <div className={styles.heroTop}>
          <div className={styles.available}>
            <span>{dashboard.isHistorical ? t('dashboard.closedResult') : t('dashboard.available')}</span>
            <strong className={dashboard.available.isNegative() ? styles.negative : undefined}>{money(dashboard.available.cents)}</strong>
          </div>
          {dashboard.bankBalance !== null && (
            <section className={styles.bank} aria-labelledby="bank-balance-title">
              <h2 id="bank-balance-title">{t('dashboard.bankBalance')}</h2>
              <strong className={dashboard.bankBalance.isNegative() ? styles.negative : undefined}>{money(dashboard.bankBalance.cents)}</strong>
            </section>
          )}
        </div>
        <p className={styles.historical}>{t(dashboard.bankBalance === null ? 'dashboard.historicalBankUnavailable' : 'dashboard.bankExplanation')}</p>
        <dl className={styles.metrics}>
          <div><dt>{t('dashboard.income')}</dt><dd>{money(dashboard.income.cents)}</dd></div>
          <div><dt>{t('dashboard.paid')}</dt><dd>{money(dashboard.paid.cents)}</dd></div>
          <div><dt>{t('dashboard.pending')}</dt><dd>{money(dashboard.pending.cents)}</dd></div>
        </dl>
      </div>
      {dashboard.accounts.some((account) => account.balance.isNegative()) && (
        <p className={styles.warning} role="alert">{t('dashboard.negativeBalance')}</p>
      )}
      <section aria-labelledby="accounts-title">
        <div className={styles.sectionHeading}>
          <h2 id="accounts-title">{t('dashboard.accounts')}</h2>
          {!dashboard.isHistorical && <Link className={styles.manageLink} to={localizedPath(locale, 'accountsCatalog')}>{t('dashboard.manageAccounts')}</Link>}
        </div>
        <ul className={styles.accounts}>
          {dashboard.accounts.map((account) => (
            <li className={styles.account} key={account.id}>
              <div className={styles.accountHeader}>
                <span>{account.name}{account.isArchived ? ` (${t('dashboard.archived')})` : ''}</span>
                <div><span className={styles.balanceLabel}>{t('dashboard.accountAvailable')}</span>
                  <strong className={account.balance.isNegative() ? styles.negative : undefined}>{money(account.balance.cents)}</strong>
                </div>
              </div>
              <p className={styles.spending}>{t('dashboard.spentOfBudget', {
                spent: money(account.spent.cents), allocated: money(account.allocated.cents),
              })}</p>
              {account.progress === null
                ? <p className={styles.spending}>{t('dashboard.noProgress')}</p>
                : <progress className={account.balance.isNegative() ? styles.overLimit : undefined}
                    max={100} value={account.progress}
                    aria-label={t('dashboard.progressLabel', { account: account.name })}
                    aria-valuetext={t('dashboard.spentOfBudget', {
                      spent: money(account.spent.cents), allocated: money(account.allocated.cents),
                    })} />}
              {account.balance.isNegative() && <p className={styles.negative}>{t('dashboard.accountOverBudget')}</p>}
            </li>
          ))}
        </ul>
      </section>
      {!dashboard.isHistorical && <Link className={`${styles.manageLink} ${styles.closeLink}`} to={localizedPath(locale, 'monthClosing')}>{t('dashboard.closeMonth')}</Link>}
    </section>
  )
}
