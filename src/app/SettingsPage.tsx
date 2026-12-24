import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import backupSchema from '../../docs/import/schema.json?raw'
import backupExample from '../../docs/import/example.json?raw'
import { InvalidBackupError } from '../shared/infrastructure/backup/JsonBackupService'
import { SettingsView } from '../shared/ui/shell/SettingsView'
import { restoreBackupHash } from '../shared/ui/routing/routes'
import { useCurrentLocale } from '../shared/ui/routing/useLocalizedNav'
import { useAppServices, useExpenseChanges } from './AppServicesProvider'
import { BankBufferSettings } from './BankBufferSettings'
import { StoragePersistenceSettings } from './StoragePersistenceSettings'
import styles from './SettingsPage.module.css'

function downloadFile(contents: string, type: string, filename: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function SettingsPage() {
  const { t } = useTranslation('common')
  const locale = useCurrentLocale()
  const { hash } = useLocation()
  const { backup, csv } = useAppServices()
  const { notify } = useExpenseChanges()
  const fileInput = useRef<HTMLInputElement>(null)
  const restoreTitle = useRef<HTMLHeadingElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [acknowledged, setAcknowledged] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<'exportError' | 'invalid' | 'restoreError' | 'restored' | null>(null)
  const [csvError, setCsvError] = useState(false)
  const [bufferRevision, setBufferRevision] = useState(0)

  useEffect(() => {
    if (hash === restoreBackupHash) restoreTitle.current?.focus()
  }, [hash])

  async function download() {
    setBusy(true)
    setMessage(null)
    try {
      const json = await backup.export()
      downloadFile(json, 'application/json', 'your-accounts-backup.json')
    } catch (cause: unknown) {
      console.error('Unable to export backup', cause)
      setMessage('exportError')
    } finally {
      setBusy(false)
    }
  }

  async function downloadCsv(kind: 'expenses' | 'summaries') {
    setBusy(true)
    setCsvError(false)
    try {
      const labels = {
        period: t('csv.period'), date: t('csv.date'), transactionId: t('csv.transactionId'),
        accountId: t('csv.accountId'), account: t('csv.account'), description: t('csv.description'),
        amount: t('csv.amount'), state: t('csv.state'), income: t('csv.income'), fixed: t('csv.fixed'),
        paid: t('csv.paid'), pending: t('csv.pending'), expenses: t('csv.expenses'),
        available: t('csv.available'), closedAt: t('csv.closedAt'), open: t('csv.open'), closed: t('csv.closed'),
      }
      const contents = kind === 'expenses' ? await csv.expenses(locale, labels) : await csv.summaries(locale, labels)
      downloadFile(contents, 'text/csv;charset=utf-8', kind === 'expenses' ? 'expenses.csv' : 'monthly-summaries.csv')
    } catch (cause: unknown) {
      console.error('Unable to export CSV', cause)
      setCsvError(true)
    } finally {
      setBusy(false)
    }
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    setFile(event.currentTarget.files?.[0] ?? null)
    setAcknowledged(false)
    setMessage(null)
  }

  async function restore() {
    if (!file || !acknowledged) return
    setBusy(true)
    setMessage(null)
    try {
      await backup.restore(await file.text())
      notify()
      setBufferRevision((value) => value + 1)
      setFile(null)
      if (fileInput.current) fileInput.current.value = ''
      setAcknowledged(false)
      setMessage('restored')
    } catch (cause: unknown) {
      console.error('Unable to restore backup', cause)
      setMessage(cause instanceof InvalidBackupError ? 'invalid' : 'restoreError')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <SettingsView />
      <BankBufferSettings key={bufferRevision} busy={busy} setBusy={setBusy} />
      <StoragePersistenceSettings />
      <section className={styles.backup}>
        <h2>{t('backup.title')}</h2>
        <p>{t('backup.description')}</p>
        <button type="button" disabled={busy} onClick={() => { void download() }}>{t('backup.export')}</button>
        <h3 id={restoreBackupHash.slice(1)} ref={restoreTitle} tabIndex={-1}>{t('backup.restoreTitle')}</h3>
        <p>{t('backup.format')}</p>
        <div className={styles.formats}>
          <button type="button" onClick={() => downloadFile(backupSchema, 'application/schema+json', 'backup-v1.schema.json')}>{t('backup.schema')}</button>
          <button type="button" onClick={() => downloadFile(backupExample, 'application/json', 'backup-v1.example.json')}>{t('backup.example')}</button>
        </div>
        <p>{t('backup.warning')}</p>
        <label>{t('backup.file')}<input ref={fileInput} type="file" accept=".json,application/json" disabled={busy} onChange={chooseFile} /></label>
        {file && (
          <label className={styles.acknowledgement}>
            <input type="checkbox" checked={acknowledged} disabled={busy} onChange={(event) => setAcknowledged(event.currentTarget.checked)} />
            {t('backup.acknowledge')}
          </label>
        )}
        <button type="button" disabled={!file || !acknowledged || busy} onClick={() => { void restore() }}>
          {busy ? t('backup.working') : t('backup.restore')}
        </button>
        {message && <p role={message === 'restored' ? 'status' : 'alert'}>{t(`backup.${message}`)}</p>}
      </section>
      <section className={styles.backup}>
        <h2>{t('csv.title')}</h2>
        <p>{t('csv.explanation')}</p>
        <button type="button" disabled={busy} onClick={() => { void downloadCsv('expenses') }}>{t('csv.downloadExpenses')}</button>
        <button type="button" disabled={busy} onClick={() => { void downloadCsv('summaries') }}>{t('csv.downloadSummaries')}</button>
        {csvError && <p role="alert">{t('csv.error')}</p>}
      </section>
    </>
  )
}
