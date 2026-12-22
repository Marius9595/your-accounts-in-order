import { useEffect, useState } from 'react'
import type { Dashboard } from '../budgeting/application/GetDashboard'
import { DashboardView } from '../budgeting/ui/views/DashboardView'
import { useAppServices } from './AppServicesProvider'

type DashboardState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; dashboard: Dashboard | null }

export function DashboardPage() {
  const { getDashboard } = useAppServices()
  const [state, setState] = useState<DashboardState>({ status: 'loading' })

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
  }, [getDashboard])

  return <DashboardView state={state} />
}
