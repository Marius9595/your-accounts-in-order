import { useRef, useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { InvalidBackupError } from '../shared/infrastructure/backup/JsonBackupService'
import { SettingsView } from '../shared/ui/shell/SettingsView'
import { useAppServices, useExpenseChanges } from './AppServicesProvider'
import styles from './SettingsPage.module.css'

export function SettingsPage() {
  const { t } = useTranslation('common')
  const { backup } = useAppServices()
  const { notify } = useExpenseChanges()
  const fileInput = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [acknowledged, setAcknowledged] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<'exportError' | 'invalid' | 'restoreError' | 'restored' | null>(null)

  async function download() {
    setBusy(true)
    setMessage(null)
    try {
      const json = await backup.export()
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'your-accounts-backup.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (cause: unknown) {
      console.error('Unable to export backup', cause)
      setMessage('exportError')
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
      <section className={styles.backup}>
        <h2>{t('backup.title')}</h2>
        <p>{t('backup.description')}</p>
        <button type="button" disabled={busy} onClick={() => { void download() }}>{t('backup.export')}</button>
        <h3>{t('backup.restoreTitle')}</h3>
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
    </>
  )
}
