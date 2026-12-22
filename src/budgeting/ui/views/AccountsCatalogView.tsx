import { type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { Account } from '../../domain/Account'
import { localizedPath } from '../../../shared/ui/routing/routes'
import { useCurrentLocale } from '../../../shared/ui/routing/useLocalizedNav'
import styles from './AccountsCatalogView.module.css'

type CatalogState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; accounts: Account[]; hasBudget: boolean }

interface Props {
  state: CatalogState
  busy: boolean
  actionError: 'invalid' | 'failed' | null
  onCreate(name: string, limit: string): Promise<boolean>
  onEdit(id: string, name: string, limit?: string): Promise<boolean>
  onArchive(id: string): Promise<boolean>
  onReactivate(id: string): Promise<boolean>
}

function formValues(form: HTMLFormElement): { name: string; limit: string } {
  const data = new FormData(form)
  const name = data.get('name')
  const limit = data.get('limit')
  return {
    name: typeof name === 'string' ? name : '',
    limit: typeof limit === 'string' ? limit : '',
  }
}

export function AccountsCatalogView({ state, busy, actionError, onCreate, onEdit, onArchive, onReactivate }: Props) {
  const { t } = useTranslation('budgeting')
  const locale = useCurrentLocale()

  function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const { name, limit } = formValues(form)
    void onCreate(name, limit).then((success) => { if (success) form.reset() })
  }

  function editAccount(event: FormEvent<HTMLFormElement>, account: Account) {
    event.preventDefault()
    const { name, limit } = formValues(event.currentTarget)
    void onEdit(account.id, name, account.isResidual ? undefined : limit)
  }

  return (
    <section className={styles.catalog}>
      <header>
        <Link to={localizedPath(locale, 'dashboard')}>{t('accountsCatalog.back')}</Link>
        <h1>{t('accountsCatalog.title')}</h1>
      </header>
      {state.status === 'loading' && <p role="status">{t('accountsCatalog.loading')}</p>}
      {state.status === 'error' && <p role="alert">{t('accountsCatalog.loadError')}</p>}
      {actionError && <p role="alert" className={styles.error}>
        {actionError === 'invalid' ? t('accountsCatalog.invalid') : t('accountsCatalog.saveError')}
      </p>}
      {state.status === 'ready' && !state.hasBudget && <p>{t('accountsCatalog.noBudget')}</p>}
      {state.status === 'ready' && state.hasBudget && (
        <>
          <form onSubmit={createAccount} className={styles.card}>
            <h2>{t('accountsCatalog.newAccount')}</h2>
            <label>{t('accountsCatalog.name')}<input name="name" required maxLength={100} disabled={busy} /></label>
            <label>{t('accountsCatalog.limit')}<input name="limit" inputMode="decimal" defaultValue="0.00" required maxLength={20} disabled={busy} /></label>
            <button type="submit" disabled={busy}>{t('accountsCatalog.create')}</button>
          </form>
          <section aria-labelledby="catalog-list-title">
            <h2 id="catalog-list-title">{t('accountsCatalog.list')}</h2>
            <div className={styles.list}>
              {state.accounts.map((account) => (
                <form key={account.id} onSubmit={(event) => editAccount(event, account)} className={styles.card} aria-label={account.name}>
                  <h3>{account.name}</h3>
                  <p>{account.isResidual ? t('accountsCatalog.residual') : account.isSavings ? t('accountsCatalog.savings') : account.status === 'ACTIVE' ? t('accountsCatalog.active') : t('accountsCatalog.archived')}</p>
                  <label>{t('accountsCatalog.name')}<input key={`${account.id}-${account.name}`} name="name" defaultValue={account.name} required maxLength={100} disabled={busy} /></label>
                  {account.allocation.kind === 'CAPPED' && (
                    <label>{t('accountsCatalog.limit')}<input key={`${account.id}-${account.allocation.limit.cents}`} name="limit" inputMode="decimal" defaultValue={account.allocation.limit.toDecimal()} required maxLength={20} disabled={busy} /></label>
                  )}
                  <div className={styles.actions}>
                    <button type="submit" disabled={busy}>{t('accountsCatalog.save')}</button>
                    {!account.isResidual && !account.isSavings && (
                      <button type="button" className={styles.secondary} disabled={busy} onClick={() => {
                        void (account.status === 'ACTIVE' ? onArchive(account.id) : onReactivate(account.id))
                      }}>
                        {account.status === 'ACTIVE' ? t('accountsCatalog.archive') : t('accountsCatalog.reactivate')}
                      </button>
                    )}
                  </div>
                </form>
              ))}
            </div>
          </section>
        </>
      )}
    </section>
  )
}
