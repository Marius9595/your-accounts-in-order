import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { Account } from '../../../budgeting/domain/Account'
import type { ExpenseLedger } from '../../application/GetExpenseLedger'
import type { Transaction } from '../../domain/Transaction'
import { calendarDateValue, formatCalendarDate } from '../../../shared/ui/i18n/calendarDate'
import { formatMoney } from '../../../shared/ui/i18n/formatters'
import { useCurrentLocale } from '../../../shared/ui/routing/useLocalizedNav'
import styles from './ExpensesLedgerView.module.css'

type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; ledger: ExpenseLedger }
interface ExpenseInput { amount: string; accountId: string; date: string; description: string }

interface Props {
  state: State
  query: string
  accountId: string
  scope: 'current' | 'all'
  searching: boolean
  busy: boolean
  error: 'invalid' | 'failed' | null
  onQuery(value: string): void
  onAccount(value: string): void
  onScope(value: 'current' | 'all'): void
  onRetry(): void
  onEdit(id: string, input: ExpenseInput): Promise<boolean>
  onDelete(id: string): Promise<boolean>
}

interface EditorProps {
  transaction: Transaction
  accountName: string | null
  accounts: Account[]
  busy: boolean
  onSave(input: ExpenseInput): Promise<boolean>
  onCancel(): void
}

function ExpenseEditor({ transaction, accountName, accounts, busy, onSave, onCancel }: EditorProps) {
  const { t } = useTranslation('expenses')
  const options = accounts.filter((account) => account.status === 'ACTIVE' || account.id === transaction.accountId)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const amount = data.get('amount')
    const accountId = data.get('account')
    const date = data.get('date')
    const description = data.get('description')
    if (typeof amount !== 'string' || typeof accountId !== 'string' || typeof date !== 'string' || typeof description !== 'string') {
      throw new Error('Missing expense form fields')
    }
    void onSave({ amount, accountId, date, description }).then((success) => { if (success) onCancel() })
  }

  return (
    <form onSubmit={submit} className={styles.form}>
      <label>{t('quick.amount')}<input name="amount" inputMode="decimal" defaultValue={transaction.amount.toDecimal()} required maxLength={20} disabled={busy} /></label>
      <label>{t('quick.account')}
        <select name="account" defaultValue={transaction.accountId} required disabled={busy}>
          {!options.some((account) => account.id === transaction.accountId) && (
            <option value={transaction.accountId}>{accountName ?? t('ledger.unknownAccount', { id: transaction.accountId })}</option>
          )}
          {options.map((account) => <option key={account.id} value={account.id}>{account.name}{account.status === 'ARCHIVED' ? ` (${t('ledger.archived')})` : ''}</option>)}
        </select>
      </label>
      <label>{t('quick.date')}<input name="date" type="date" defaultValue={calendarDateValue(transaction.bookedAt)} required disabled={busy} /></label>
      <label>{t('quick.description')}<input name="description" defaultValue={transaction.description} maxLength={200} disabled={busy} /></label>
      <div className={styles.actions}>
        <button type="submit" disabled={busy}>{t('ledger.save')}</button>
        <button type="button" className={styles.secondary} disabled={busy} onClick={onCancel}>{t('ledger.cancel')}</button>
      </div>
    </form>
  )
}

export function ExpensesLedgerView({
  state, query, accountId, scope, searching, busy, error,
  onQuery, onAccount, onScope, onRetry, onEdit, onDelete,
}: Props) {
  const { t } = useTranslation('expenses')
  const locale = useCurrentLocale()
  const [expanded, setExpanded] = useState<string | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const disabled = busy || searching

  function toggle(id: string) {
    setExpanded(expanded === id ? null : id)
    setEditing(null)
    setDeleting(null)
  }

  return (
    <section className={styles.ledger}>
      <h1 className={styles.srOnly}>{t('title')}</h1>
      {state.status === 'loading' && <p role="status">{t('ledger.loading')}</p>}
      {state.status === 'error' && <div role="alert"><p>{t('ledger.loadError')}</p><button type="button" onClick={onRetry}>{t('ledger.retry')}</button></div>}
      {error && <p role="alert" className={styles.error}>{error === 'invalid' ? t('ledger.invalid') : t('ledger.saveError')}</p>}
      {state.status === 'ready' && (
        <>
          <div className={styles.filters}>
            <label className={styles.search}>
              <span className={styles.srOnly}>{t('ledger.search')}</span>
              <input type="search" value={query} placeholder={t('ledger.searchPlaceholder')} onChange={(event) => onQuery(event.currentTarget.value)} />
            </label>
            <div className={styles.filterRow}>
              <label className={styles.account}>
                <span className={styles.srOnly}>{t('ledger.accountFilter')}</span>
                <select value={accountId} onChange={(event) => onAccount(event.currentTarget.value)}>
                  <option value="">{t('ledger.allAccounts')}</option>
                  {state.ledger.accounts.map((account) => <option key={account.id} value={account.id}>{account.name}{account.status === 'ARCHIVED' ? ` (${t('ledger.archived')})` : ''}</option>)}
                </select>
              </label>
              <div role="group" aria-label={t('ledger.periodFilter')} className={styles.segmented}>
                <button type="button" aria-pressed={scope === 'current'} onClick={() => onScope('current')}>{t('ledger.month')}</button>
                <button type="button" aria-pressed={scope === 'all'} onClick={() => onScope('all')}>{t('ledger.everything')}</button>
              </div>
            </div>
            <p className={styles.footer}>
              <span>{t('ledger.count', { count: state.ledger.entries.length })}</span>
              <span>{t('ledger.total')} <strong>{formatMoney(state.ledger.total.cents, locale)}</strong></span>
            </p>
          </div>
          {searching && <p role="status">{t('ledger.searching')}</p>}
          <div className={styles.days} aria-busy={searching}>
            {!searching && state.ledger.entries.length === 0 && <p className={styles.empty}>{t('ledger.empty')}</p>}
            {state.ledger.days.map((day) => (
              <section key={day.date} className={styles.day} aria-labelledby={`day-${day.date}`}>
                <header>
                  <h2 id={`day-${day.date}`}><time dateTime={day.date}>{formatCalendarDate(day.entries[0].transaction.bookedAt, locale)}</time></h2>
                  <span>{formatMoney(day.total.cents, locale)}</span>
                </header>
                <ul className={styles.list}>
                  {day.entries.map(({ transaction, accountName, editable }) => {
                    const name = transaction.description || t('ledger.noDescription')
                    const open = expanded === transaction.id
                    const content = (
                      <>
                        <span className={styles.text}>
                          <span className={styles.name}>{name}</span>
                          <span className={styles.meta}>{accountName ?? t('ledger.unknownAccount', { id: transaction.accountId })}</span>
                        </span>
                        <span className={styles.amount}>{formatMoney(transaction.amount.cents, locale)}</span>
                      </>
                    )
                    return (
                      <li key={transaction.id} className={styles.card}>
                        {editable ? (
                          <button type="button" className={styles.entry} aria-expanded={open} onClick={() => toggle(transaction.id)}>
                            {content}
                            <span className={styles.srOnly}>{t('ledger.actions', { name })}</span>
                          </button>
                        ) : (
                          <div className={styles.entry}>{content}</div>
                        )}
                        {!editable && <p className={styles.note}>{t('ledger.historical')}</p>}
                        {editable && open && (
                          <div className={styles.panel}>
                            {editing === transaction.id ? (
                              <ExpenseEditor transaction={transaction} accountName={accountName} accounts={state.ledger.accounts} busy={disabled}
                                onSave={(input) => onEdit(transaction.id, input)} onCancel={() => setEditing(null)} />
                            ) : deleting === transaction.id ? (
                              <>
                                <p>{t('ledger.confirmDelete')}</p>
                                <div className={styles.actions}>
                                  <button type="button" disabled={disabled} onClick={() => {
                                    void onDelete(transaction.id).then((success) => { if (success) setDeleting(null) })
                                  }}>{t('ledger.confirm')}</button>
                                  <button type="button" className={styles.secondary} disabled={disabled} onClick={() => setDeleting(null)}>{t('ledger.cancel')}</button>
                                </div>
                              </>
                            ) : (
                              <div className={styles.actions}>
                                <button type="button" disabled={disabled} onClick={() => setEditing(transaction.id)}>{t('ledger.edit')}</button>
                                <button type="button" className={styles.secondary} disabled={disabled} onClick={() => setDeleting(transaction.id)}>{t('ledger.delete')}</button>
                              </div>
                            )}
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </section>
  )
}