import { useEffect, useState } from 'react'
import type { OpenBudget } from '../budgeting/domain/OpenBudget'
import type { PaymentSchedule } from '../budgeting/domain/FixedObligation'
import { CommitmentsView } from '../budgeting/ui/views/CommitmentsView'
import type { ObligationInput } from '../budgeting/ui/views/ObligationsSection'
import { Money } from '../shared/domain/Money'
import { useAppServices } from './AppServicesProvider'

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; budget: OpenBudget | null }

export function CommitmentsPage() {
  const { getCurrentBudget, manageIncomes, manageObligations, idGenerator } = useAppServices()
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
      console.error('Unable to update budget', error)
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
      onCreateObligation={(input) => perform((budget) => {
        const amount = Money.fromDecimal(input.amount)
        const id = idGenerator.generate()
        const schedule = paymentSchedule(input)
        return schedule.kind === 'RECURRING'
          ? manageObligations.addRecurring(budget.period, id, input.name, amount)
          : manageObligations.addInstallment(budget.period, id, input.name, amount, schedule.remainingPayments)
      })}
      onEditObligation={(id, input) => perform((budget) =>
        manageObligations.edit(budget.period, id, input.name, Money.fromDecimal(input.amount), paymentSchedule(input)))}
      onSetPaid={(id, paid) => perform((budget) => manageObligations.setSettlement(budget.period, id, paid ? 'PAID' : 'PENDING'))}
      onRemoveObligation={(id) => perform((budget) => manageObligations.remove(budget.period, id))}
    />
  )
}

function paymentSchedule(input: ObligationInput): PaymentSchedule {
  if (input.kind === 'RECURRING') return { kind: 'RECURRING' }
  if (!/^\d+$/.test(input.remainingPayments)) throw new RangeError('Invalid installment count')
  const remainingPayments = Number(input.remainingPayments)
  if (!Number.isSafeInteger(remainingPayments) || remainingPayments < 1) throw new RangeError('Invalid installment count')
  return { kind: 'INSTALLMENT', remainingPayments }
}
