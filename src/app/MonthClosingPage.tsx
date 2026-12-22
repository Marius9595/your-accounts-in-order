import { useEffect, useState } from 'react'
import { ClosingDataChangedError, type MonthClosingPreview, type MonthClosingResult } from '../budgeting/domain/MonthClosingRepository'
import { MonthClosingView } from '../budgeting/ui/views/MonthClosingView'
import { useAppServices, useExpenseChanges } from './AppServicesProvider'

type State =
  | { status: 'loading' }
  | { status: 'empty' }
  | { status: 'error' }
  | { status: 'ready'; preview: MonthClosingPreview }
  | { status: 'done'; result: MonthClosingResult }

export function MonthClosingPage() {
  const { getCurrentBudget, closeMonth } = useAppServices()
  const { revision } = useExpenseChanges()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<'stale' | 'failed' | null>(null)

  useEffect(() => {
    let active = true
    void (async () => {
      setState({ status: 'loading' })
      setError(null)
      try {
        const budget = await getCurrentBudget.current()
        if (!budget) {
          if (active) setState({ status: 'empty' })
          return
        }
        const preview = await closeMonth.preview(budget.period)
        if (active) setState({ status: 'ready', preview })
      } catch (cause: unknown) {
        console.error('Unable to prepare month closing', cause)
        if (active) setState({ status: 'error' })
      }
    })()
    return () => { active = false }
  }, [getCurrentBudget, closeMonth, revision, attempt])

  async function confirm() {
    if (state.status !== 'ready') return
    setBusy(true)
    setError(null)
    try {
      const result = await closeMonth.execute(state.preview)
      setState({ status: 'done', result })
    } catch (cause: unknown) {
      console.error('Unable to close budget month', cause)
      setError(cause instanceof ClosingDataChangedError ? 'stale' : 'failed')
    } finally {
      setBusy(false)
    }
  }

  return <MonthClosingView state={state} busy={busy} error={error} onConfirm={confirm} onReload={() => setAttempt((value) => value + 1)} />
}
