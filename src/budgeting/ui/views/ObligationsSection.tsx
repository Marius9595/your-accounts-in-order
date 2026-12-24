import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { FixedObligation, TermHorizon } from '../../domain/FixedObligation'
import type { OpenBudget } from '../../domain/OpenBudget'
import { formatMoney } from '../../../shared/ui/i18n/formatters'
import { useCurrentLocale } from '../../../shared/ui/routing/useLocalizedNav'
import styles from './AccountsCatalogView.module.css'
import rowStyles from './CommitmentsView.module.css'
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

type Settlement = 'ALL' | 'PAID' | 'PENDING'

const horizons: TermHorizon[] = ['FIXED', 'SHORT_TERM', 'MEDIUM_TERM', 'LONG_TERM']
const horizonKeys = {
  FIXED: 'obligations.fixed',
  SHORT_TERM: 'obligations.shortTerm',
  MEDIUM_TERM: 'obligations.mediumTerm',
  LONG_TERM: 'obligations.longTerm',
} as const
const settlements = [
  { value: 'ALL', key: 'obligations.all' },
  { value: 'PENDING', key: 'obligations.pendingPlural' },
  { value: 'PAID', key: 'obligations.paidPlural' },
] as const

interface EditorProps {
  obligation?: FixedObligation
  busy: boolean
  onSave(input: ObligationInput): Promise<boolean>
  onRemove?(): Promise<boolean>
  onCancel?(): void
}

function ObligationEditor({ obligation, busy, onSave, onRemove, onCancel }: EditorProps) {
  const { t } = useTranslation('budgeting')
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
    <form onSubmit={submit} className={`${styles.card} ${rowStyles.editor}`} aria-label={obligation ? `${t('obligations.editor')}: ${obligation.name}` : t('obligations.new')}>
      {!obligation && <h3>{t('obligations.new')}</h3>}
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
          {onCancel && <button type="button" className={styles.secondary} disabled={busy} onClick={onCancel}>{t('commitments.cancel')}</button>}
        </div>
      )}
    </form>
  )
}

export function ObligationsSection({ budget, busy, onCreate, onEdit, onSetPaid, onRemove }: Props) {
  const { t } = useTranslation('budgeting')
  const locale = useCurrentLocale()
  const [horizon, setHorizon] = useState<'ALL' | TermHorizon>('ALL')
  const [settlement, setSettlement] = useState<Settlement>('ALL')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const visible = budget.obligations.filter((obligation) =>
    (horizon === 'ALL' || obligation.horizon() === horizon)
    && (settlement === 'ALL' || obligation.settlementStatus === settlement),
  )
  const totals = horizons.map((item) => ({ item, cents: budget.totalObligationsByHorizon(item).cents }))
  const pendingCount = budget.obligations.filter((obligation) => !obligation.isPaid).length

  return (
    <section aria-labelledby="obligations-title" className={obligationStyles.section}>
      <h2 id="obligations-title" className={rowStyles.srOnly}>{t('obligations.title')}</h2>
      <dl className={obligationStyles.summary}>
        <div>
          <dt>{t('obligations.pendingTotal')}</dt>
          <dd>{formatMoney(budget.totalPendingPayments().cents, locale)}</dd>
          <dd className={obligationStyles.hint}>{t('obligations.pendingCount', { count: pendingCount })}</dd>
        </div>
        <div>
          <dt>{t('dashboard.paid')}</dt>
          <dd>{formatMoney(budget.paidObligations().cents, locale)}</dd>
          <dd className={obligationStyles.hint}>{t('obligations.ofTotal', { total: formatMoney(budget.totalFixedObligations().cents, locale) })}</dd>
        </div>
      </dl>
      <section className={obligationStyles.distribution} aria-labelledby="obligations-distribution">
        <header>
          <h3 id="obligations-distribution">{t('obligations.distribution')}</h3>
          <span>{formatMoney(budget.totalFixedObligations().cents, locale)}</span>
        </header>
        {totals.some(({ cents }) => cents > 0) && (
          <div className={obligationStyles.bar} aria-hidden="true">
            {totals.map(({ item, cents }) => <span key={item} data-horizon={item} style={{ flexGrow: cents }} />)}
          </div>
        )}
        <dl className={obligationStyles.totals}>
          {totals.map(({ item, cents }) => <div key={item} data-horizon={item}><dt>{t(horizonKeys[item])}</dt><dd>{formatMoney(cents, locale)}</dd></div>)}
        </dl>
      </section>
      <div className={obligationStyles.toolbar}>
        <div role="group" aria-label={t('obligations.filterStatus')} className={rowStyles.segmented}>
          {settlements.map(({ value, key }) => (
            <button key={value} type="button" aria-pressed={settlement === value} onClick={() => setSettlement(value)}>{t(key)}</button>
          ))}
        </div>
        <button type="button" className={rowStyles.add} aria-expanded={creating} onClick={() => setCreating(!creating)}>{t('obligations.add')}</button>
      </div>
      {creating && (
        <ObligationEditor busy={busy} onCancel={() => setCreating(false)}
          onSave={(input) => onCreate(input).then((success) => { if (success) setCreating(false); return success })} />
      )}
      <label className={obligationStyles.horizonFilter}>
        <span>{t('obligations.filterHorizonShort')}</span>
        <select value={horizon} onChange={(event) => {
          const value = event.currentTarget.value
          const match = horizons.find((item) => item === value)
          setHorizon(match ?? 'ALL')
        }}>
          <option value="ALL">{t('obligations.all')}</option>
          {horizons.map((item) => <option key={item} value={item}>{t(horizonKeys[item])}</option>)}
        </select>
      </label>
      <ul className={rowStyles.rows}>
        {visible.length === 0 && <li className={rowStyles.empty}>{t('obligations.empty')}</li>}
        {visible.map((obligation) => {
          const open = expanded === obligation.id
          return (
            <li key={obligation.id} className={rowStyles.row} data-paid={obligation.isPaid}>
              <div className={rowStyles.summary}>
                <label className={obligationStyles.switch}>
                  <input type="checkbox" role="switch" checked={obligation.isPaid} disabled={busy}
                    aria-label={t('obligations.paidToggle', { name: obligation.name })}
                    onChange={(event) => { void onSetPaid(obligation.id, event.currentTarget.checked) }} />
                  <span aria-hidden="true" />
                </label>
                <button type="button" className={rowStyles.toggle} aria-expanded={open}
                  onClick={() => setExpanded(open ? null : obligation.id)}>
                  <span className={rowStyles.text}>
                    <span className={rowStyles.name}>{obligation.name}</span>
                    <span className={rowStyles.meta}>
                      <strong>{t(horizonKeys[obligation.horizon()])}</strong>
                      {' · '}
                      {obligation.schedule.kind === 'INSTALLMENT'
                        ? `${t('obligations.installments', { count: obligation.schedule.remainingPayments })} · ${formatMoney(obligation.remainingLiability().cents, locale)}`
                        : t('obligations.monthly')}
                    </span>
                  </span>
                  <span className={rowStyles.amount}>{formatMoney(obligation.monthlyAmount.cents, locale)}</span>
                  <span className={rowStyles.srOnly}>{t('commitments.edit', { name: obligation.name })}</span>
                </button>
              </div>
              {open && (
                <ObligationEditor obligation={obligation} busy={busy} onCancel={() => setExpanded(null)}
                  onSave={(input) => onEdit(obligation.id, input).then((success) => { if (success) setExpanded(null); return success })}
                  onRemove={() => onRemove(obligation.id)} />
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}