import { useEffect, useState } from 'react'
import type { ExpenseLedger } from '../expenses/application/GetExpenseLedger'
import { ExpensesLedgerView } from '../expenses/ui/views/ExpensesLedgerView'
import { Money } from '../shared/domain/Money'
import { parseCalendarDate } from '../shared/ui/i18n/calendarDate'
import { useAppServices, useExpenseChanges } from './AppServicesProvider'

type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; ledger: ExpenseLedger }

export function ExpensesLedgerPage() {
  const { getExpenseLedger, updateExpense, deleteExpense } = useAppServices()
  const { revision, notify } = useExpenseChanges()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [query, setQuery] = useState('')
  const [accountId, setAccountId] = useState('')
  const [scope, setScope] = useState<'current' | 'all'>('all')
  const [searching, setSearching] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<'invalid' | 'failed' | null>(null)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true
    setSearching(true)
    void getExpenseLedger.execute(query, accountId || undefined, scope).then(
      (ledger) => {
        if (active) {
          setState({ status: 'ready', ledger })
          setSearching(false)
        }
      },
      (cause: unknown) => {
        console.error('Unable to load expense ledger', cause)
        if (active) {
          setState({ status: 'error' })
          setSearching(false)
        }
      },
    )
    return () => { active = false }
  }, [getExpenseLedger, query, accountId, scope, revision, retry])

  async function perform(action: () => Promise<unknown>): Promise<boolean> {
    setBusy(true)
    setError(null)
    try {
      await action()
      notify()
      return true
    } catch (cause: unknown) {
      console.error('Unable to change expense', cause)
      setError(cause instanceof RangeError ? 'invalid' : 'failed')
      return false
    } finally {
      setBusy(false)
    }
  }

  return (
    <ExpensesLedgerView
      state={state} query={query} accountId={accountId} scope={scope} searching={searching} busy={busy} error={error}
      onQuery={setQuery} onAccount={setAccountId} onScope={setScope} onRetry={() => setRetry((value) => value + 1)}
      onEdit={(id, input) => perform(() => updateExpense.execute(id, {
        amount: Money.fromDecimal(input.amount),
        accountId: input.accountId,
        bookedAt: parseCalendarDate(input.date),
        description: input.description,
      }))}
      onDelete={(id) => perform(() => deleteExpense.execute(id))}
    />
  )
}
