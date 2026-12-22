import { useEffect, useState } from 'react'
import type { OpenBudget } from '../budgeting/domain/OpenBudget'
import { CommitmentsView } from '../budgeting/ui/views/CommitmentsView'
import { Money } from '../shared/domain/Money'
import { useAppServices } from './AppServicesProvider'

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; budget: OpenBudget | null }

export function CommitmentsPage() {
  const { getCurrentBudget, manageIncomes, idGenerator } = useAppServices()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<'invalid' | 'failed' | null>(null)

  useEffect(() => {
    let active = true
    void getCurrentBudget.current().then(
      (budget) => { if (active) setState({ status: 'ready', budget }) },
      (error: unknown) => {
        console.error('Unable to load current budget', error)
        if (active) setState({ status: 'error' })
      },
    )
    return () => { active = false }
  }, [getCurrentBudget])

  async function perform(action: (budget: OpenBudget) => Promise<OpenBudget>): Promise<boolean> {
    if (state.status !== 'ready' || !state.budget) return false
    setBusy(true)
    setActionError(null)
    try {
      const budget = await action(state.budget)
      setState({ status: 'ready', budget })
      return true
    } catch (error: unknown) {
      console.error('Unable to update income', error)
      setActionError(error instanceof RangeError ? 'invalid' : 'failed')
      return false
    } finally {
      setBusy(false)
    }
  }

  return (
    <CommitmentsView
      state={state}
      busy={busy}
      actionError={actionError}
      onCreate={(name, amount) => perform((budget) => manageIncomes.add(budget.period, idGenerator.generate(), name, Money.fromDecimal(amount)))}
      onEdit={(id, name, amount) => perform((budget) => manageIncomes.edit(budget.period, id, name, Money.fromDecimal(amount)))}
      onRemove={(id) => perform((budget) => manageIncomes.remove(budget.period, id))}
    />
  )
}
