import { useCallback, useEffect, useState } from 'react'
import type { AccountsCatalog, DistributionPreview } from '../budgeting/application/GetAccountsCatalog'
import { AccountsCatalogView } from '../budgeting/ui/views/AccountsCatalogView'
import { Money } from '../shared/domain/Money'
import { useAppServices } from './AppServicesProvider'

type CatalogState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; catalog: AccountsCatalog | null }

type AccountDrafts = Readonly<Record<string, { name: string; limit?: string }>>

function parseLimits(drafts: AccountDrafts): Map<string, Money> {
  return new Map(Object.entries(drafts).flatMap(([id, { limit }]) => limit === undefined ? [] : [[id, Money.fromDecimal(limit)] as const]))
}

function parseEdits(drafts: AccountDrafts): Map<string, { name: string; limit?: Money }> {
  return new Map(Object.entries(drafts).map(([id, { name, limit }]) => [id, { name, limit: limit === undefined ? undefined : Money.fromDecimal(limit) }]))
}

export function AccountsCatalogPage() {
  const { manageAccounts, getAccountsCatalog, reorderAccounts, idGenerator } = useAppServices()
  const [state, setState] = useState<CatalogState>({ status: 'loading' })
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<'invalid' | 'failed' | null>(null)

  const load = useCallback(async () => ({ status: 'ready' as const, catalog: await getAccountsCatalog.execute() }), [getAccountsCatalog])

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

  function previewDistribution(drafts: AccountDrafts): { distribution: DistributionPreview; valid: boolean } {
    if (state.status !== 'ready' || !state.catalog) throw new Error('The account catalog is not loaded')
    try {
      return { distribution: state.catalog.preview(parseLimits(drafts)), valid: true }
    } catch (error: unknown) {
      if (error instanceof RangeError) return { distribution: state.catalog.preview(new Map()), valid: false }
      throw error
    }
  }

  return (
    <AccountsCatalogView
      state={state}
      busy={busy}
      actionError={actionError}
      onCreate={(name, limit) => perform(() => manageAccounts.createCapped(idGenerator.generate(), name, Money.fromDecimal(limit)))}
      onArchive={(id) => perform(() => manageAccounts.archive(id))}
      onReactivate={(id) => perform(() => manageAccounts.reactivate(id))}
      previewDistribution={previewDistribution}
      onDistribute={(drafts) => perform(() => manageAccounts.editMany(parseEdits(drafts)))}
      onReorder={(ids) => perform(() => reorderAccounts.execute(ids))}
    />
  )
}
