import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Dashboard } from '../budgeting/application/GetDashboard'
import { DashboardView } from '../budgeting/ui/views/DashboardView'
import { FiscalMonth } from '../shared/domain/FiscalMonth'
import { useAppServices, useDemoSession, useExpenseChanges } from './AppServicesProvider'

type DashboardState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; dashboard: Dashboard | null }

export function DashboardPage() {
  const { getDashboard, initializeBudget } = useAppServices()
  const demo = useDemoSession()
  const { t } = useTranslation('common')
  const { revision } = useExpenseChanges()
  const [state, setState] = useState<DashboardState>({ status: 'loading' })
  const [initializing, setInitializing] = useState(false)
  const [initializationFailed, setInitializationFailed] = useState(false)
  const [demoFailed, setDemoFailed] = useState(false)
  const [selectedPeriod, setSelectedPeriod] = useState<FiscalMonth | undefined>()
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    void getDashboard.execute(selectedPeriod).then(
      (dashboard) => {
        if (active) setState({ status: 'ready', dashboard })
      },
      (error: unknown) => {
        console.error('Unable to load dashboard', error)
        if (active) setState({ status: 'error' })
      },
    )
    return () => { active = false }
  }, [getDashboard, revision, selectedPeriod, attempt])

  function selectPeriod(key: string) {
    try {
      const period = FiscalMonth.fromKey(key)
      setState({ status: 'loading' })
      setSelectedPeriod(period)
    } catch (error: unknown) {
      console.error('Unable to select budget month', error)
      setState({ status: 'error' })
    }
  }

  function retry() {
    setState({ status: 'loading' })
    setSelectedPeriod(undefined)
    setAttempt((value) => value + 1)
  }

  async function initialize(residualName: string, savingsName: string) {
    setInitializing(true)
    setInitializationFailed(false)
    try {
      await initializeBudget.execute(residualName, savingsName)
      const dashboard = await getDashboard.execute()
      if (!dashboard) throw new Error('Initialized budget could not be loaded')
      setSelectedPeriod(undefined)
      setState({ status: 'ready', dashboard })
    } catch (error: unknown) {
      console.error('Unable to initialize or reload budget', error)
      setInitializationFailed(true)
    } finally {
      setInitializing(false)
    }
  }

  async function tryDemo() {
    setInitializing(true)
    setDemoFailed(false)
    try {
      await demo.start({
        residual: t('demo.sample.residual'), savings: t('demo.sample.savings'), food: t('demo.sample.food'),
        leisure: t('demo.sample.leisure'), salary: t('demo.sample.salary'), rent: t('demo.sample.rent'),
        loan: t('demo.sample.loan'), expense: t('demo.sample.expense'),
      })
    } catch (error: unknown) {
      console.error('Unable to start demo', error)
      setDemoFailed(true)
    } finally {
      setInitializing(false)
    }
  }

  return (
    <DashboardView
      state={state}
      initializing={initializing}
      initializationFailed={initializationFailed}
      demoFailed={demoFailed}
      canStartDemo={demo.name === null}
      onInitialize={initialize}
      onStartDemo={tryDemo}
      onSelectPeriod={selectPeriod}
      onRetry={retry}
    />
  )
}
