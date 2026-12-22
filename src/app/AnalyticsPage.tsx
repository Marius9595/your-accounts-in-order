import { useEffect, useState } from 'react'
import type { HistoryWindow } from '../analytics/domain/HistoricalMonths'
import { AnalyticsView, type AnalyticsState } from '../analytics/ui/views/AnalyticsView'
import { useAppServices, useExpenseChanges } from './AppServicesProvider'

export function AnalyticsPage() {
  const { getSavingsEvolution, getAccountCalibration, getLiquidityRadar, getBurnRate } = useAppServices()
  const { revision } = useExpenseChanges()
  const [state, setState] = useState<AnalyticsState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [window, setWindow] = useState<HistoryWindow>(3)

  useEffect(() => {
    let active = true
    void Promise.all([
      getSavingsEvolution.execute(),
      getAccountCalibration.execute(window),
      getLiquidityRadar.execute(),
      getBurnRate.execute(window),
    ]).then(
      ([savings, calibration, liquidity, burnRate]) => {
        if (active) setState({ status: 'ready', savings, calibration, liquidity, burnRate })
      },
      (error: unknown) => {
        console.error('Unable to load analytics', error)
        if (active) setState({ status: 'error' })
      },
    )
    return () => { active = false }
  }, [getSavingsEvolution, getAccountCalibration, getLiquidityRadar, getBurnRate, revision, attempt, window])

  function retry() {
    setState({ status: 'loading' })
    setAttempt((value) => value + 1)
  }

  function changeWindow(next: HistoryWindow) {
    if (next === window) return
    setState({ status: 'loading' })
    setWindow(next)
  }

  return <AnalyticsView state={state} window={window} onWindowChange={changeWindow} onRetry={retry} />
}
