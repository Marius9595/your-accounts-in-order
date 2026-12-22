import { useEffect, useState } from 'react'
import type { Dashboard } from '../budgeting/application/GetDashboard'
import { DashboardView } from '../budgeting/ui/views/DashboardView'
import { useAppServices, useExpenseChanges } from './AppServicesProvider'

type DashboardState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; dashboard: Dashboard | null }

export function DashboardPage() {
  const { getDashboard, initializeBudget } = useAppServices()
  const { revision } = useExpenseChanges()
  const [state, setState] = useState<DashboardState>({ status: 'loading' })
  const [initializing, setInitializing] = useState(false)
  const [initializationFailed, setInitializationFailed] = useState(false)

  useEffect(() => {
    let active = true
    void getDashboard.execute().then(
      (dashboard) => {
        if (active) setState({ status: 'ready', dashboard })
      },
      (error: unknown) => {
        console.error('Unable to load dashboard', error)
        if (active) setState({ status: 'error' })
      },
    )
    return () => { active = false }
  }, [getDashboard, revision])

  async function initialize(residualName: string) {
    setInitializing(true)
    setInitializationFailed(false)
    try {
      await initializeBudget.execute(residualName)
      const dashboard = await getDashboard.execute()
      if (!dashboard) throw new Error('Initialized budget could not be loaded')
      setState({ status: 'ready', dashboard })
    } catch (error: unknown) {
      console.error('Unable to initialize or reload budget', error)
      setInitializationFailed(true)
    } finally {
      setInitializing(false)
    }
  }

  return (
    <DashboardView
      state={state}
      initializing={initializing}
      initializationFailed={initializationFailed}
      onInitialize={initialize}
    />
  )
}
