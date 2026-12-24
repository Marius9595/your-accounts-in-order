import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { OpenBudget } from '../budgeting/domain/OpenBudget'
import { Money } from '../shared/domain/Money'
import { parseCalendarDate } from '../shared/ui/i18n/calendarDate'
import { useAppServices, useExpenseChanges } from './AppServicesProvider'
import styles from './QuickExpense.module.css'

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; budget: OpenBudget | null; today: string }

function localDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function QuickExpense({ highlighted }: { highlighted?: boolean }) {
  const { t } = useTranslation('expenses')
  const [open, setOpen] = useState(false)

  return (
    <>
      <button type="button" className={styles.trigger} aria-label={t('quick.open')} aria-haspopup="dialog"
        data-tour-highlight={highlighted || undefined} onClick={() => setOpen(true)}>
        <span className={styles.plus} aria-hidden="true">+</span>
        <span aria-hidden="true">{t('quick.openShort')}</span>
      </button>
      {open && <QuickExpenseDialog onClose={() => setOpen(false)} />}
    </>
  )
}

function QuickExpenseDialog({ onClose }: { onClose(): void }) {
  const { t } = useTranslation('expenses')
  const { getCurrentBudget, registerExpense, clock } = useAppServices()
  const { notify } = useExpenseChanges()
  const dialog = useRef<HTMLDialogElement>(null)
  const [state, setState] = useState<State>({ status: 'loading' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<'invalid' | 'failed' | null>(null)

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal()
    let active = true
    void getCurrentBudget.current().then(
      (budget) => { if (active) setState({ status: 'ready', budget, today: localDate(clock.now()) }) },
      (cause: unknown) => {
        console.error('Unable to load budget for expense entry', cause)
        if (active) setState({ status: 'error' })
      },
    )
    return () => { active = false }
  }, [getCurrentBudget, clock])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (state.status !== 'ready' || !state.budget) return
    const data = new FormData(event.currentTarget)
    setBusy(true)
    setError(null)
    try {
      const amount = data.get('amount')
      const account = data.get('account')
      const date = data.get('date')
      const description = data.get('description')
      if (typeof amount !== 'string' || typeof account !== 'string' || typeof date !== 'string' || typeof description !== 'string') {
        throw new RangeError('Missing expense fields')
      }
      await registerExpense.execute(Money.fromDecimal(amount), account, state.budget.period, description, parseCalendarDate(date))
      notify()
      onClose()
    } catch (cause: unknown) {
      console.error('Unable to register expense', cause)
      setError(cause instanceof RangeError ? 'invalid' : 'failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="quick-expense-title" onClose={onClose}
      onCancel={(event) => { if (busy) event.preventDefault() }}>
      <div className={styles.sheet}>
        <div className={styles.heading}>
          <h2 id="quick-expense-title">{t('quick.title')}</h2>
          <button type="button" className={styles.close} disabled={busy} onClick={onClose} aria-label={t('quick.close')}>×</button>
        </div>
        {state.status === 'loading' && <p role="status">{t('quick.loading')}</p>}
        {state.status === 'error' && <p role="alert">{t('quick.loadError')}</p>}
        {state.status === 'ready' && !state.budget && <p>{t('quick.noBudget')}</p>}
        {error && <p role="alert" className={styles.error}>{error === 'invalid' ? t('quick.invalid') : t('quick.saveError')}</p>}
        {state.status === 'ready' && state.budget && (
          <form onSubmit={submit} className={styles.form}>
            <label>{t('quick.amount')}<input name="amount" inputMode="decimal" required maxLength={20} autoFocus disabled={busy} /></label>
            <label>{t('quick.account')}
              <select name="account" required defaultValue="" disabled={busy}>
                <option value="" disabled>{t('quick.chooseAccount')}</option>
                {state.budget.accounts.filter((account) => account.status === 'ACTIVE').map((account) => (
                  <option key={account.id} value={account.id}>{account.name}</option>
                ))}
              </select>
            </label>
            <label>{t('quick.description')}<textarea name="description" rows={2} maxLength={200} disabled={busy} /></label>
            <label className={styles.date}>{t('quick.date')}<input name="date" type="date" defaultValue={state.today} required disabled={busy} /></label>
            <p>{t('quick.period', { period: state.budget.period.toKey() })}</p>
            <div className={styles.actions}>
              <button type="button" className={styles.cancel} disabled={busy} onClick={onClose}>{t('ledger.cancel')}</button>
              <button type="submit" className={styles.save} disabled={busy}>{t('quick.save')}</button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  )
}
