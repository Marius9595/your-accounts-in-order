import { useEffect, useState } from 'react'
import { AnalyticsView, type AnalyticsState } from '../analytics/ui/views/AnalyticsView'
import { useAppServices, useExpenseChanges } from './AppServicesProvider'

export function AnalyticsPage() {
  const { getSavingsEvolution } = useAppServices()
  const { revision } = useExpenseChanges()
  const [state, setState] = useState<AnalyticsState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    void getSavingsEvolution.execute().then(
      (savings) => {
        if (active) setState({ status: 'ready', savings })
      },
      (error: unknown) => {
        console.error('Unable to load savings evolution', error)
        if (active) setState({ status: 'error' })
      },
    )
    return () => { active = false }
  }, [getSavingsEvolution, revision, attempt])

  function retry() {
    setState({ status: 'loading' })
    setAttempt((value) => value + 1)
  }

  return <AnalyticsView state={state} onRetry={retry} />
}
