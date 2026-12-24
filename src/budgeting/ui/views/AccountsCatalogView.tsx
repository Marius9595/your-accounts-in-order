import { useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { AccountCatalogRow, AccountsCatalog, DistributionPreview } from '../../application/GetAccountsCatalog'
import type { Account } from '../../domain/Account'
import { formatMoney } from '../../../shared/ui/i18n/formatters'
import { localizedPath } from '../../../shared/ui/routing/routes'
import { useCurrentLocale } from '../../../shared/ui/routing/useLocalizedNav'
import styles from './AccountsCatalogView.module.css'

type CatalogState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; catalog: AccountsCatalog | null }

type Draft = { name: string; limit?: string }
type Drafts = Readonly<Record<string, Draft>>

interface Props {
  state: CatalogState
  busy: boolean
  actionError: 'invalid' | 'failed' | null
  onCreate(name: string, limit: string): Promise<boolean>
  onArchive(id: string): Promise<boolean>
  onReactivate(id: string): Promise<boolean>
  previewDistribution(drafts: Drafts): { distribution: DistributionPreview; valid: boolean }
  onDistribute(drafts: Drafts): Promise<boolean>
  onReorder(ids: readonly string[]): Promise<boolean>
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

function draftOf(account: Account): Draft {
  return account.allocation.kind === 'CAPPED'
    ? { name: account.name, limit: account.allocation.limit.toDecimal() }
    : { name: account.name }
}

function pendingDrafts(drafts: Drafts, rows: readonly AccountCatalogRow[]): Drafts {
  return Object.fromEntries(rows.flatMap(({ account }) => {
    const draft = drafts[account.id]
    if (account.status !== 'ACTIVE' || !draft) return []
    const original = draftOf(account)
    return draft.name !== original.name || draft.limit !== original.limit ? [[account.id, draft]] : []
  }))
}

export function AccountsCatalogView({ state, busy, actionError, onCreate, onArchive, onReactivate, previewDistribution, onDistribute, onReorder }: Props) {
  const { t } = useTranslation('budgeting')
  const locale = useCurrentLocale()
  const [creating, setCreating] = useState(false)
  const [drafts, setDrafts] = useState<Drafts>({})
  const [openId, setOpenId] = useState<string | null>(null)
  const [dragging, setDragging] = useState<{ id: string; ids: readonly string[] } | null>(null)
  const [savedOrder, setSavedOrder] = useState<readonly string[] | null>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const money = (cents: number) => formatMoney(cents, locale)

  if (state.status === 'loading') return <p role="status">{t('accountsCatalog.loading')}</p>
  if (state.status === 'error') return <p role="alert">{t('accountsCatalog.loadError')}</p>

  const back = <Link className={styles.back} to={localizedPath(locale, 'dashboard')}>{t('accountsCatalog.back')}</Link>
  const catalog = state.catalog
  if (!catalog) {
    return <section className={styles.catalog}>{back}<h1>{t('accountsCatalog.title')}</h1><p>{t('accountsCatalog.noBudget')}</p></section>
  }

  const pending = pendingDrafts(drafts, catalog.rows)
  const dirty = Object.keys(pending).length > 0
  const { distribution, valid } = previewDistribution(pending)
  const figuresById = new Map(distribution.rows.map((row) => [row.account.id, row.figures]))
  const activeRows = catalog.rows.filter(({ account }) => account.status === 'ACTIVE')
  const orderedIds = dragging?.ids ?? savedOrder ?? activeRows.map(({ account }) => account.id)
  const rows = [
    ...orderedIds.flatMap((id) => activeRows.filter(({ account }) => account.id === id)),
    ...activeRows.filter(({ account }) => !orderedIds.includes(account.id)),
    ...catalog.rows.filter(({ account }) => account.status !== 'ACTIVE'),
  ]
  const currentIds = rows.filter(({ account }) => account.status === 'ACTIVE').map(({ account }) => account.id)

  function persistOrder(ids: readonly string[]) {
    setSavedOrder(ids)
    void onReorder(ids).then(() => setSavedOrder((current) => (current === ids ? null : current)))
  }

  function moveTo(ids: readonly string[], id: string, targetIndex: number): string[] {
    const next = ids.filter((item) => item !== id)
    next.splice(Math.max(0, Math.min(targetIndex, next.length)), 0, id)
    return next
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, id: string) {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging({ id, ids: currentIds })
  }

  function drag(event: PointerEvent<HTMLButtonElement>) {
    if (!dragging || !listRef.current) return
    if (event.clientY < 120) window.scrollBy(0, -12)
    if (event.clientY > window.innerHeight - 140) window.scrollBy(0, 12)
    const target = Array.from(listRef.current.querySelectorAll<HTMLElement>('[data-sortable-id]')).find((element) => {
      const bounds = element.getBoundingClientRect()
      return event.clientY >= bounds.top && event.clientY <= bounds.bottom
    })
    const targetId = target?.dataset.sortableId
    if (!targetId || targetId === dragging.id) return
    setDragging({ id: dragging.id, ids: moveTo(dragging.ids, dragging.id, dragging.ids.indexOf(targetId)) })
  }

  function endDrag() {
    if (!dragging) return
    const changed = dragging.ids.some((id, index) => id !== activeRows[index]?.account.id)
    setDragging(null)
    if (changed) persistOrder(dragging.ids)
  }

  function moveWithKeyboard(event: KeyboardEvent<HTMLButtonElement>, id: string) {
    const offset = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0
    if (offset === 0) return
    event.preventDefault()
    const index = currentIds.indexOf(id)
    if (index + offset < 0 || index + offset >= currentIds.length) return
    persistOrder(moveTo(currentIds, id, index + offset))
    // React moves the row's DOM node, which drops focus from the handle.
    requestAnimationFrame(() => listRef.current
      ?.querySelector<HTMLButtonElement>(`[data-sortable-id="${CSS.escape(id)}"] button`)
      ?.focus())
  }

  function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const { name, limit } = formValues(form)
    void onCreate(name, limit).then((success) => {
      if (success) {
        form.reset()
        setCreating(false)
      }
    })
  }

  function change(account: Account, field: keyof Draft, value: string) {
    setDrafts((current) => ({ ...current, [account.id]: { ...(current[account.id] ?? draftOf(account)), [field]: value } }))
  }

  function discard() {
    setDrafts({})
    setOpenId(null)
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void onDistribute(pending).then((success) => { if (success) discard() })
  }

  const openRowVisible = openId !== null && catalog.rows.some(({ account }) => account.id === openId)
  const saveBar = dirty && (
    <div className={styles.saveBar}>
      <p role={valid && !distribution.overAllocated ? 'status' : 'alert'} className={valid && !distribution.overAllocated ? styles.pending : styles.error}>
        {!valid
          ? t('accountsCatalog.distribution.invalid')
          : distribution.overAllocated ? t('accountsCatalog.distribution.overAllocated') : t('accountsCatalog.distribution.pending')}
      </p>
      <div className={styles.saveActions}>
        <button type="button" className={styles.secondary} disabled={busy} onClick={discard}>{t('accountsCatalog.cancel')}</button>
        <button type="submit" className={styles.primary} disabled={busy || !valid}>{t('accountsCatalog.distribution.save')}</button>
      </div>
    </div>
  )

  return (
    <section className={styles.catalog}>
      {back}
      <div className={styles.heading}>
        <h1>{t('accountsCatalog.heading', { count: catalog.rows.length })}</h1>
        <button type="button" className={styles.primary} aria-expanded={creating} onClick={() => setCreating((value) => !value)}>
          {t('accountsCatalog.add')}
        </button>
      </div>

      {creating && (
        <form onSubmit={createAccount} className={styles.card} aria-label={t('accountsCatalog.newAccount')}>
          <h2>{t('accountsCatalog.newAccount')}</h2>
          <label>{t('accountsCatalog.name')}<input name="name" required maxLength={100} disabled={busy} /></label>
          <label>{t('accountsCatalog.limit')}<input name="limit" inputMode="decimal" defaultValue="0.00" required maxLength={20} disabled={busy} /></label>
          <div className={styles.actions}>
            <button type="submit" disabled={busy}>{t('accountsCatalog.create')}</button>
            <button type="button" className={styles.secondary} disabled={busy} onClick={() => setCreating(false)}>{t('accountsCatalog.cancel')}</button>
          </div>
        </form>
      )}

      <form onSubmit={save} className={styles.distribution} aria-labelledby="distribution-title">
        <section className={styles.summary} aria-live="polite">
          <h2 id="distribution-title">{t('accountsCatalog.distribution.title')}</h2>
          <dl className={styles.figures}>
            <div><dt>{t('accountsCatalog.distribution.initial')}</dt><dd>{money(distribution.initialAvailable.cents)}</dd></div>
            <div><dt>{t('accountsCatalog.distribution.assigned')}</dt><dd>{money(distribution.assigned.cents)}</dd></div>
            <div className={distribution.overAllocated ? styles.over : styles.auto}>
              <dt>{t('accountsCatalog.distribution.residual')}</dt><dd>{money(distribution.residual.cents)}</dd>
            </div>
          </dl>
          <progress
            className={`${styles.bar} ${styles.summaryBar} ${distribution.overAllocated ? styles.overLimit : ''}`}
            max={100}
            value={distribution.assignedShare}
            aria-hidden="true"
          />
          <p className={styles.hint}>{t('accountsCatalog.distribution.hint')}</p>
          {!openRowVisible && saveBar}
        </section>

        <p id="reorder-hint" className={styles.srOnly}>{t('accountsCatalog.moveHint')}</p>
        <ul ref={listRef} className={styles.list} aria-label={t('accountsCatalog.list')}>
          {rows.map(({ account }) => {
            const figures = figuresById.get(account.id) ?? null
            const draft = drafts[account.id] ?? draftOf(account)
            const open = openId === account.id
            const archived = account.status === 'ARCHIVED'
            const negative = figures?.balance.isNegative() ?? false
            const tone = negative ? styles.overLimit : figures?.progress != null && figures.progress >= 85 ? styles.nearLimit : ''
            const editorId = `account-editor-${account.id}`
            return (
              <li
                key={account.id}
                className={styles.row}
                data-archived={archived}
                data-open={open}
                data-changed={account.id in pending}
                data-dragging={dragging?.id === account.id}
                data-sortable-id={archived ? undefined : account.id}
              >
                <div className={styles.rowHeader}>
                {!archived && (
                  <button
                    type="button"
                    className={styles.handle}
                    aria-label={t('accountsCatalog.move', { name: account.name })}
                    aria-describedby="reorder-hint"
                    onPointerDown={(event) => startDrag(event, account.id)}
                    onPointerMove={drag}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    onKeyDown={(event) => moveWithKeyboard(event, account.id)}
                  >
                    <span aria-hidden="true">{'\u283F'}</span>
                  </button>
                )}
                <button
                  type="button"
                  className={styles.toggle}
                  aria-expanded={open}
                  aria-controls={editorId}
                  onClick={() => setOpenId(open ? null : account.id)}
                >
                  <span className={styles.main}>
                    <span className={styles.name}>
                      {archived ? account.name : draft.name || account.name}
                      {account.isResidual && <span className={styles.badge}>{t('accountsCatalog.auto')}</span>}
                      {account.isSavings && <span className={styles.badge}>{t('accountsCatalog.savingsBadge')}</span>}
                      {archived && <span className={styles.mutedBadge}>{t('accountsCatalog.archived')}</span>}
                    </span>
                    {figures && (
                      <span className={styles.meta}>
                        <progress className={`${styles.bar} ${tone}`} max={100} value={figures.progress ?? 0} aria-hidden="true" />
                        <span>{t('accountsCatalog.spentOf', { spent: money(figures.spent.cents), allocated: money(figures.allocated.cents) })}</span>
                      </span>
                    )}
                  </span>
                  {figures && (
                    <strong className={`${styles.balance} ${negative ? styles.negative : ''}`}>
                      <span className={styles.srOnly}>{t('accountsCatalog.available')}: </span>{money(figures.balance.cents)}
                    </strong>
                  )}
                  <span className={styles.chevron} aria-hidden="true">{'\u203A'}</span>
                </button>
                </div>

                {open && (
                  <div id={editorId} className={styles.editor}>
                    {!archived && (
                      <label className={styles.field}>
                        <span>{t('accountsCatalog.name')}</span>
                        <input
                          value={draft.name}
                          onChange={(event) => change(account, 'name', event.currentTarget.value)}
                          aria-label={t('accountsCatalog.nameOf', { name: account.name })}
                          required
                          maxLength={100}
                          disabled={busy}
                        />
                      </label>
                    )}
                    {!archived && draft.limit !== undefined && (
                      <label className={`${styles.field} ${styles.amountField}`}>
                        <span>{t('accountsCatalog.assignedLabel')}</span>
                        <input
                          value={draft.limit}
                          onChange={(event) => change(account, 'limit', event.currentTarget.value)}
                          aria-label={t('accountsCatalog.limitOf', { name: account.name })}
                          aria-invalid={!valid && account.id in pending}
                          inputMode="decimal"
                          required
                          maxLength={20}
                          disabled={busy}
                          autoFocus
                        />
                      </label>
                    )}
                    {account.isResidual && <p className={styles.note}>{t('accountsCatalog.autoHint')}</p>}
                    {account.isSavings && <p className={styles.note}>{t('accountsCatalog.savingsHint')}</p>}
                    {archived && <p className={styles.note}>{t('accountsCatalog.archivedHint')}</p>}
                    {!archived && !account.isResidual && !account.isSavings && (
                      <button type="button" className={styles.rowAction} disabled={busy} onClick={() => { void onArchive(account.id) }}>
                        {t('accountsCatalog.archive')}
                      </button>
                    )}
                    {archived && (
                      <button type="button" className={styles.rowAction} disabled={busy} onClick={() => { void onReactivate(account.id) }}>
                        {t('accountsCatalog.reactivate')}
                      </button>
                    )}
                    {saveBar}
                  </div>
                )}
              </li>
            )
          })}
        </ul>

        {actionError && (
          <p role="alert" className={styles.error}>
            {actionError === 'invalid' ? t('accountsCatalog.invalid') : t('accountsCatalog.saveError')}
          </p>
        )}
      </form>
    </section>
  )
}
