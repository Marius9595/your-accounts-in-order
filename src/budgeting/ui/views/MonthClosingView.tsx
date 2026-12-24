import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { MonthClosingPreview, MonthClosingResult } from '../../domain/MonthClosingRepository'
import { formatMoney, formatMonth } from '../../../shared/ui/i18n/formatters'
import { localizedPath } from '../../../shared/ui/routing/routes'
import { useCurrentLocale } from '../../../shared/ui/routing/useLocalizedNav'
import styles from './MonthClosingView.module.css'

type State =
  | { status: 'loading' }
  | { status: 'empty' }
  | { status: 'error' }
  | { status: 'ready'; preview: MonthClosingPreview }
  | { status: 'done'; result: MonthClosingResult }

interface Props {
  state: State
  busy: boolean
  error: 'stale' | 'failed' | null
  onConfirm(): Promise<void>
  onReload(): void
}

function ClosingSummary({ preview, busy, error, onConfirm, onReload }: {
  preview: MonthClosingPreview
  busy: boolean
  error: Props['error']
  onConfirm(): Promise<void>
  onReload(): void
}) {
  const { t } = useTranslation('budgeting')
  const locale = useCurrentLocale()
  const [acknowledged, setAcknowledged] = useState(false)
  const { report } = preview
  const next = preview.period.next()
  const nextMonth = formatMonth(next.year, next.month, locale)

  return (
    <>
      <section className={`${styles.result} ${report.surplus.isNegative() ? styles.deficit : styles.surplus}`}>
        <h2>{report.surplus.isNegative() ? t('monthClosing.deficit') : t('monthClosing.surplus')}</h2>
        <strong>{formatMoney(report.surplus.cents, locale)}</strong>
        <p>{report.surplus.isNegative() ? t('monthClosing.deficitExplanation') : t('monthClosing.surplusExplanation')}</p>
      </section>
      <section className={styles.info}>
        <h2>{t('monthClosing.nextOpens', { month: nextMonth })}</h2>
        <ul>
          <li>{t('monthClosing.clonesBudget')}</li>
          <li>{t('monthClosing.fixedPending')}</li>
        </ul>
        <h3>{t('monthClosing.finished')}</h3>
        {report.finishedObligations.length === 0
          ? <p>{t('monthClosing.noneFinished')}</p>
          : <ul>{report.finishedObligations.map((obligation) => (
            <li key={obligation.id}>{obligation.name}: {formatMoney(obligation.monthlyAmount.cents, locale)}</li>
          ))}</ul>}
        <p>{t('monthClosing.released')}: <strong>{formatMoney(report.monthlyLiquidityReleased.cents, locale)}</strong></p>
      </section>
      {!preview.pendingPayments.isZero() && (
        <p className={styles.warning} role="alert">{t('monthClosing.pending', { amount: formatMoney(preview.pendingPayments.cents, locale) })}</p>
      )}
      <p className={styles.note}>{t('monthClosing.backupWarning')} <Link to={localizedPath(locale, 'settings')}>{t('monthClosing.backupLink')}</Link></p>
      <label className={styles.acknowledgement}>
        <input type="checkbox" checked={acknowledged} disabled={busy || error !== null} onChange={(event) => setAcknowledged(event.currentTarget.checked)} />
        {t('monthClosing.acknowledge')}
      </label>
      {error && <p className={styles.warning} role="alert">{error === 'stale' ? t('monthClosing.stale') : t('monthClosing.saveError')}</p>}
      {error && <button type="button" className={styles.secondary} disabled={busy} onClick={onReload}>{t('monthClosing.refresh')}</button>}
      <button type="button" className={styles.primary} disabled={!acknowledged || busy || error !== null} onClick={() => { void onConfirm() }}>
        {busy ? t('monthClosing.closing') : t('monthClosing.confirm')}
      </button>
    </>
  )
}

export function MonthClosingView({ state, busy, error, onConfirm, onReload }: Props) {
  const { t } = useTranslation('budgeting')
  const locale = useCurrentLocale()

  return (
    <section className={styles.closing}>
      <article className={styles.panel}>
        <header className={styles.header}>
          <div>
            <h1>{t('monthClosing.title')}</h1>
            {state.status === 'ready' && (
              <p>{t('monthClosing.transition', {
                from: formatMonth(state.preview.period.year, state.preview.period.month, locale),
                to: formatMonth(state.preview.period.next().year, state.preview.period.next().month, locale),
              })}</p>
            )}
          </div>
          <Link to={localizedPath(locale, 'dashboard')} className={styles.close} aria-label={t('monthClosing.back')}>
            <span aria-hidden="true">{'\u00D7'}</span>
          </Link>
        </header>
        {state.status === 'loading' && <p role="status">{t('monthClosing.loading')}</p>}
        {state.status === 'empty' && <p>{t('monthClosing.noBudget')}</p>}
        {state.status === 'error' && (
          <div role="alert"><p>{t('monthClosing.loadError')}</p><button type="button" className={styles.secondary} onClick={onReload}>{t('monthClosing.refresh')}</button></div>
        )}
        {state.status === 'ready' && (
          <ClosingSummary key={state.preview.revision} preview={state.preview} busy={busy} error={error} onConfirm={onConfirm} onReload={onReload} />
        )}
        {state.status === 'done' && (
          <>
            <p role="status" className={`${styles.result} ${styles.surplus}`}>{t('monthClosing.success', { month: formatMonth(state.result.open.period.year, state.result.open.period.month, locale) })}</p>
            <Link to={localizedPath(locale, 'dashboard')} className={`${styles.primary} ${styles.linkButton}`}>{t('monthClosing.back')}</Link>
          </>
        )}
      </article>
    </section>
  )
}