import { useCallback, useEffect, useState } from 'react'
import type { Account } from '../budgeting/domain/Account'
import { AccountsCatalogView } from '../budgeting/ui/views/AccountsCatalogView'
import { Money } from '../shared/domain/Money'
import { useAppServices } from './AppServicesProvider'

type CatalogState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; accounts: Account[]; hasBudget: boolean }

export function AccountsCatalogPage() {
  const { manageAccounts, getCurrentBudget, idGenerator } = useAppServices()
  const [state, setState] = useState<CatalogState>({ status: 'loading' })
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<'invalid' | 'failed' | null>(null)

  const load = useCallback(async () => {
    const [accounts, budget] = await Promise.all([manageAccounts.list(), getCurrentBudget.current()])
    return { status: 'ready' as const, accounts, hasBudget: budget !== null }
  }, [getCurrentBudget, manageAccounts])

  useEffect(() => {
    let active = true
    void load().then(
      (next) => { if (active) setState(next) },
      (error: unknown) => {
        console.error('Unable to load account catalog', error)
        if (active) setState({ status: 'error' })
      },
    )
    return () => { active = false }
  }, [load])

  async function perform(action: () => Promise<unknown>): Promise<boolean> {
    setBusy(true)
    setActionError(null)
    try {
      await action()
      setState(await load())
      return true
    } catch (error: unknown) {
      console.error('Unable to update account', error)
      setActionError(error instanceof RangeError ? 'invalid' : 'failed')
      return false
    } finally {
      setBusy(false)
    }
  }

  return (
    <AccountsCatalogView
      state={state}
      busy={busy}
      actionError={actionError}
      onCreate={(name, limit) => perform(() => manageAccounts.createCapped(idGenerator.generate(), name, Money.fromDecimal(limit)))}
      onEdit={(id, name, limit) => perform(() => manageAccounts.edit(id, name, limit === undefined ? undefined : Money.fromDecimal(limit)))}
      onArchive={(id) => perform(() => manageAccounts.archive(id))}
      onReactivate={(id) => perform(() => manageAccounts.reactivate(id))}
    />
  )
}
