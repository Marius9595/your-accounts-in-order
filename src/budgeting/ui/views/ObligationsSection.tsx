import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { FixedObligation, TermHorizon } from '../../domain/FixedObligation'
import type { OpenBudget } from '../../domain/OpenBudget'
import { formatMoney } from '../../../shared/ui/i18n/formatters'
import { useCurrentLocale } from '../../../shared/ui/routing/useLocalizedNav'
import styles from './AccountsCatalogView.module.css'
import obligationStyles from './ObligationsSection.module.css'

export type ObligationInput = {
  name: string
  amount: string
} & ({ kind: 'RECURRING' } | { kind: 'INSTALLMENT'; remainingPayments: string })

interface Props {
  budget: OpenBudget
  busy: boolean
  onCreate(input: ObligationInput): Promise<boolean>
  onEdit(id: string, input: ObligationInput): Promise<boolean>
  onSetPaid(id: string, paid: boolean): Promise<boolean>
  onRemove(id: string): Promise<boolean>
}

const horizons: TermHorizon[] = ['FIXED', 'SHORT_TERM', 'MEDIUM_TERM', 'LONG_TERM']
const horizonKeys = {
  FIXED: 'obligations.fixed',
  SHORT_TERM: 'obligations.shortTerm',
  MEDIUM_TERM: 'obligations.mediumTerm',
  LONG_TERM: 'obligations.longTerm',
} as const

interface EditorProps {
  obligation?: FixedObligation
  busy: boolean
  onSave(input: ObligationInput): Promise<boolean>
  onSetPaid?(paid: boolean): Promise<boolean>
  onRemove?(): Promise<boolean>
}

function ObligationEditor({ obligation, busy, onSave, onSetPaid, onRemove }: EditorProps) {
  const { t } = useTranslation('budgeting')
  const locale = useCurrentLocale()
  const [kind, setKind] = useState<'RECURRING' | 'INSTALLMENT'>(obligation?.schedule.kind ?? 'RECURRING')
  const [confirming, setConfirming] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const name = data.get('name')
    const amount = data.get('amount')
    const remainingPayments = data.get('remainingPayments')
    if (typeof name !== 'string' || typeof amount !== 'string' || (kind === 'INSTALLMENT' && typeof remainingPayments !== 'string')) {
      throw new Error('Missing obligation form fields')
    }
    let input: ObligationInput
    if (kind === 'RECURRING') {
      input = { kind, name, amount }
    } else {
      if (typeof remainingPayments !== 'string') throw new Error('Missing installment count')
      input = { kind, name, amount, remainingPayments }
    }
    void onSave(input).then((success) => {
      if (success && !obligation) {
        form.reset()
        setKind('RECURRING')
      }
    })
  }

  return (
    <form onSubmit={submit} className={styles.card} aria-label={obligation ? `${t('obligations.editor')}: ${obligation.name}` : t('obligations.new')}>
      <h3>{obligation?.name ?? t('obligations.new')}</h3>
      {obligation && (
        <>
          <p>{t(horizonKeys[obligation.horizon()])}</p>
          {obligation.schedule.kind === 'INSTALLMENT' && (
            <p>{t('obligations.remainingLiability')}: {formatMoney(obligation.remainingLiability().cents, locale)}</p>
          )}
          <label className={obligationStyles.paid}>
            <input type="checkbox" checked={obligation.isPaid} disabled={busy} onChange={(event) => {
              if (onSetPaid) void onSetPaid(event.currentTarget.checked)
            }} />
            {t('obligations.paid')}
          </label>
        </>
      )}
      <label>{t('commitments.name')}<input key={`${obligation?.id}-${obligation?.name}`} name="name" defaultValue={obligation?.name ?? ''} required maxLength={100} disabled={busy} /></label>
      <label>{t('commitments.amount')}<input key={`${obligation?.id}-${obligation?.monthlyAmount.cents}`} name="amount" inputMode="decimal" defaultValue={obligation?.monthlyAmount.toDecimal() ?? '0.00'} required maxLength={20} disabled={busy} /></label>
      <label>{t('obligations.type')}
        <select value={kind} disabled={busy} onChange={(event) => setKind(event.currentTarget.value === 'INSTALLMENT' ? 'INSTALLMENT' : 'RECURRING')}>
          <option value="RECURRING">{t('obligations.recurring')}</option>
          <option value="INSTALLMENT">{t('obligations.installment')}</option>
        </select>
      </label>
      {kind === 'INSTALLMENT' && (
        <label>{t('obligations.remainingPayments')}
          <input
            key={obligation?.schedule.kind === 'INSTALLMENT' ? obligation.schedule.remainingPayments : 'new'}
            name="remainingPayments" type="number" inputMode="numeric" min="1" step="1" required disabled={busy}
            defaultValue={obligation?.schedule.kind === 'INSTALLMENT' ? obligation.schedule.remainingPayments : 1}
          />
        </label>
      )}
      {confirming ? (
        <>
          <p>{t('obligations.confirmRemove')}</p>
          <div className={styles.actions}>
            <button type="button" disabled={busy} onClick={() => {
              if (onRemove) void onRemove().then((success) => { if (success) setConfirming(false) })
            }}>{t('commitments.confirm')}</button>
            <button type="button" className={styles.secondary} disabled={busy} onClick={() => setConfirming(false)}>{t('commitments.cancel')}</button>
          </div>
        </>
      ) : (
        <div className={styles.actions}>
          <button type="submit" disabled={busy}>{obligation ? t('commitments.save') : t('obligations.create')}</button>
          {obligation && <button type="button" className={styles.secondary} disabled={busy} onClick={() => setConfirming(true)}>{t('commitments.remove')}</button>}
        </div>
      )}
    </form>
  )
}

export function ObligationsSection({ budget, busy, onCreate, onEdit, onSetPaid, onRemove }: Props) {
  const { t } = useTranslation('budgeting')
  const locale = useCurrentLocale()
  const [horizon, setHorizon] = useState<'ALL' | TermHorizon>('ALL')
  const [settlement, setSettlement] = useState<'ALL' | 'PAID' | 'PENDING'>('ALL')
  const visible = budget.obligations.filter((obligation) =>
    (horizon === 'ALL' || obligation.horizon() === horizon)
    && (settlement === 'ALL' || obligation.settlementStatus === settlement),
  )
  const totals = horizons.map((item) => ({ item, cents: budget.totalObligationsByHorizon(item).cents }))

  return (
    <section aria-labelledby="obligations-title" className={obligationStyles.section}>
      <h2 id="obligations-title">{t('obligations.title')}</h2>
      <dl className={obligationStyles.summary}>
        <div><dt>{t('obligations.pendingTotal')}</dt><dd>{formatMoney(budget.totalPendingPayments().cents, locale)}</dd></div>
        <div><dt>{t('dashboard.paid')}</dt><dd>{formatMoney(budget.paidObligations().cents, locale)}</dd></div>
      </dl>
      <section className={obligationStyles.distribution} aria-labelledby="obligations-distribution">
        <h3 id="obligations-distribution">{t('obligations.distribution')}</h3>
        {totals.some(({ cents }) => cents > 0) && (
          <div className={obligationStyles.bar} aria-hidden="true">
            {totals.map(({ item, cents }) => <span key={item} data-horizon={item} style={{ flexGrow: cents }} />)}
          </div>
        )}
        <dl className={obligationStyles.totals}>
          {totals.map(({ item, cents }) => <div key={item} data-horizon={item}><dt>{t(horizonKeys[item])}</dt><dd>{formatMoney(cents, locale)}</dd></div>)}
        </dl>
      </section>
      <div className={obligationStyles.filters}>
        <label>{t('obligations.filterHorizon')}
          <select value={horizon} onChange={(event) => {
            const value = event.currentTarget.value
            const match = horizons.find((item) => item === value)
            setHorizon(match ?? 'ALL')
          }}>
            <option value="ALL">{t('obligations.all')}</option>
            {horizons.map((item) => <option key={item} value={item}>{t(horizonKeys[item])}</option>)}
          </select>
        </label>
        <label>{t('obligations.filterStatus')}
          <select value={settlement} onChange={(event) => {
            const value = event.currentTarget.value
            setSettlement(value === 'PAID' || value === 'PENDING' ? value : 'ALL')
          }}>
            <option value="ALL">{t('obligations.all')}</option>
            <option value="PENDING">{t('obligations.pending')}</option>
            <option value="PAID">{t('obligations.paidStatus')}</option>
          </select>
        </label>
      </div>
      <div className={styles.list}>
        {visible.length === 0 && <p>{t('obligations.empty')}</p>}
        {visible.map((obligation) => (
          <ObligationEditor key={obligation.id} obligation={obligation} busy={busy}
            onSave={(input) => onEdit(obligation.id, input)}
            onSetPaid={(paid) => onSetPaid(obligation.id, paid)}
            onRemove={() => onRemove(obligation.id)}
          />
        ))}
      </div>
      <ObligationEditor busy={busy} onSave={onCreate} />
    </section>
  )
}
