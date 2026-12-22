import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppServices, useExpenseChanges } from './AppServicesProvider'
import styles from './SettingsPage.module.css'

type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; amount: string }

export function BankBufferSettings({ busy, setBusy }: { busy: boolean; setBusy(value: boolean): void }) {
  const { t } = useTranslation('common')
  const { manageBankBuffer } = useAppServices()
  const { notify } = useExpenseChanges()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [message, setMessage] = useState<'invalid' | 'saveError' | 'saved' | null>(null)

  useEffect(() => {
    let active = true
    void manageBankBuffer.current().then(
      (buffer) => { if (active) setState({ status: 'ready', amount: buffer.toDecimal() }) },
      (cause: unknown) => {
        console.error('Unable to load bank buffer', cause)
        if (active) setState({ status: 'error' })
      },
    )
    return () => { active = false }
  }, [manageBankBuffer, attempt])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (state.status !== 'ready') return
    setBusy(true)
    setMessage(null)
    try {
      const buffer = await manageBankBuffer.change(state.amount)
      setState({ status: 'ready', amount: buffer.toDecimal() })
      notify()
      setMessage('saved')
    } catch (cause: unknown) {
      console.error('Unable to save bank buffer', cause)
      setMessage(cause instanceof RangeError ? 'invalid' : 'saveError')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={styles.backup} aria-labelledby="bank-buffer-title">
      <h2 id="bank-buffer-title">{t('bankBuffer.title')}</h2>
      <p>{t('bankBuffer.explanation')}</p>
      {state.status === 'loading' && <p role="status">{t('bankBuffer.loading')}</p>}
      {state.status === 'error' && (
        <>
          <p role="alert">{t('bankBuffer.loadError')}</p>
          <button type="button" disabled={busy} onClick={() => { setState({ status: 'loading' }); setAttempt((value) => value + 1) }}>{t('bankBuffer.retry')}</button>
        </>
      )}
      {state.status === 'ready' && (
        <form className={styles.bufferForm} onSubmit={(event) => { void save(event) }}>
          <label>{t('bankBuffer.amount')}
            <input type="text" inputMode="decimal" value={state.amount} required maxLength={20} disabled={busy}
              onChange={(event) => { setState({ status: 'ready', amount: event.currentTarget.value }); setMessage(null) }} />
          </label>
          <button type="submit" disabled={busy}>{t('bankBuffer.save')}</button>
        </form>
      )}
      {message && <p role={message === 'saved' ? 'status' : 'alert'}>{t(`bankBuffer.${message}`)}</p>}
    </section>
  )
}
