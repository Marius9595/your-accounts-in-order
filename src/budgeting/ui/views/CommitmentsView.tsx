import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { OpenBudget } from '../../domain/OpenBudget'
import { formatMoney, formatMonth } from '../../../shared/ui/i18n/formatters'
import { localizedPath } from '../../../shared/ui/routing/routes'
import { useCurrentLocale } from '../../../shared/ui/routing/useLocalizedNav'
import styles from './AccountsCatalogView.module.css'
import rowStyles from './CommitmentsView.module.css'
import { ObligationsSection, type ObligationInput } from './ObligationsSection'

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; budget: OpenBudget | null }

interface Props {
  state: State
  busy: boolean
  actionError: 'invalid' | 'failed' | null
  onCreate(name: string, amount: string): Promise<boolean>
  onEdit(id: string, name: string, amount: string): Promise<boolean>
  onRemove(id: string): Promise<boolean>
  onCreateObligation(input: ObligationInput): Promise<boolean>
  onEditObligation(id: string, input: ObligationInput): Promise<boolean>
  onSetPaid(id: string, paid: boolean): Promise<boolean>
  onRemoveObligation(id: string): Promise<boolean>
}

function values(form: HTMLFormElement): { name: string; amount: string } {
  const data = new FormData(form)
  const name = data.get('name')
  const amount = data.get('amount')
  return { name: typeof name === 'string' ? name : '', amount: typeof amount === 'string' ? amount : '' }
}

export function CommitmentsView({
  state, busy, actionError, onCreate, onEdit, onRemove,
  onCreateObligation, onEditObligation, onSetPaid, onRemoveObligation,
}: Props) {
  const { t } = useTranslation('budgeting')
  const locale = useCurrentLocale()
  const [removing, setRemoving] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  function createIncome(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const { name, amount } = values(form)
    void onCreate(name, amount).then((success) => {
      if (success) {
        form.reset()
        setCreating(false)
      }
    })
  }

  function editIncome(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault()
    const { name, amount } = values(event.currentTarget)
    void onEdit(id, name, amount).then((success) => { if (success) setExpanded(null) })
  }

  return (
    <section className={rowStyles.page}>
      <header>
        <h1 className={rowStyles.srOnly}>{t('commitments.title')}</h1>
        {state.status === 'ready' && state.budget && (
          <p className={rowStyles.period}>{formatMonth(state.budget.period.year, state.budget.period.month, locale)}</p>
        )}
      </header>
      {state.status === 'loading' && <p role="status">{t('commitments.loading')}</p>}
      {state.status === 'error' && <p role="alert">{t('commitments.loadError')}</p>}
      {actionError && <p role="alert" className={rowStyles.error}>
        {actionError === 'invalid' ? t('commitments.invalid') : t('commitments.saveError')}
      </p>}
      {state.status === 'ready' && !state.budget && (
        <p>{t('commitments.noBudget')} <Link to={localizedPath(locale, 'dashboard')}>{t('commitments.goToDashboard')}</Link></p>
      )}
      {state.status === 'ready' && state.budget && (
        <>
          <ObligationsSection budget={state.budget} busy={busy} onCreate={onCreateObligation}
            onEdit={onEditObligation} onSetPaid={onSetPaid} onRemove={onRemoveObligation} />
          <section aria-labelledby="income-title" className={rowStyles.page}>
            <div className={rowStyles.sectionHeader}>
              <h2 id="income-title">{t('commitments.incomes')}</h2>
              <button type="button" className={rowStyles.addSoft} aria-expanded={creating} onClick={() => setCreating(!creating)}>{t('commitments.add')}</button>
            </div>
            {creating && (
              <form onSubmit={createIncome} className={styles.card} aria-label={t('commitments.newIncome')}>
                <h3>{t('commitments.newIncome')}</h3>
                <label>{t('commitments.name')}<input name="name" required maxLength={100} disabled={busy} /></label>
                <label>{t('commitments.amount')}<input name="amount" inputMode="decimal" defaultValue="0.00" required maxLength={20} disabled={busy} /></label>
                <div className={styles.actions}>
                  <button type="submit" disabled={busy}>{t('commitments.create')}</button>
                  <button type="button" className={styles.secondary} disabled={busy} onClick={() => setCreating(false)}>{t('commitments.cancel')}</button>
                </div>
              </form>
            )}
            <ul className={rowStyles.rows}>
              {state.budget.incomes.length === 0 && <li className={rowStyles.empty}>{t('commitments.noIncomes')}</li>}
              {state.budget.incomes.map((income) => {
                const open = expanded === income.id
                return (
                  <li key={income.id} className={rowStyles.row}>
                    <button type="button" className={rowStyles.toggle} aria-expanded={open} onClick={() => setExpanded(open ? null : income.id)}>
                      <span className={rowStyles.text}><span className={rowStyles.name}>{income.name}</span></span>
                      <span className={`${rowStyles.amount} ${rowStyles.income}`}>{formatMoney(income.amount.cents, locale)}</span>
                      <span className={rowStyles.srOnly}>{t('commitments.edit', { name: income.name })}</span>
                    </button>
                    {open && (
                      <form onSubmit={(event) => editIncome(event, income.id)} className={`${styles.card} ${rowStyles.editor}`} aria-label={income.name}>
                        <label>{t('commitments.name')}<input key={`${income.id}-${income.name}`} name="name" defaultValue={income.name} required maxLength={100} disabled={busy} /></label>
                        <label>{t('commitments.amount')}<input key={`${income.id}-${income.amount.cents}`} name="amount" inputMode="decimal" defaultValue={income.amount.toDecimal()} required maxLength={20} disabled={busy} /></label>
                        {removing === income.id ? (
                          <>
                            <p>{t('commitments.confirmRemove')}</p>
                            <div className={styles.actions}>
                              <button type="button" disabled={busy} onClick={() => {
                                void onRemove(income.id).then((success) => { if (success) setRemoving(null) })
                              }}>{t('commitments.confirm')}</button>
                              <button type="button" className={styles.secondary} disabled={busy} onClick={() => setRemoving(null)}>{t('commitments.cancel')}</button>
                            </div>
                          </>
                        ) : (
                          <div className={styles.actions}>
                            <button type="submit" disabled={busy}>{t('commitments.save')}</button>
                            <button type="button" className={styles.secondary} disabled={busy} onClick={() => setRemoving(income.id)}>{t('commitments.remove')}</button>
                            <button type="button" className={styles.secondary} disabled={busy} onClick={() => setExpanded(null)}>{t('commitments.cancel')}</button>
                          </div>
                        )}
                      </form>
                    )}
                  </li>
                )
              })}
            </ul>
            <p className={rowStyles.total}>{t('commitments.totalIncome')}: <strong>{formatMoney(state.budget.totalIncome().cents, locale)}</strong></p>
          </section>
        </>
      )}
    </section>
  )
}