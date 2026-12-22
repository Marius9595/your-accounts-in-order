import { useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import {
  getStoragePersistenceStatus,
  requestStoragePersistence,
  subscribeToStoragePersistence,
} from '../shared/infrastructure/pwa/storagePersistence'
import styles from './SettingsPage.module.css'

export function StoragePersistenceSettings() {
  const { t } = useTranslation('common')
  const status = useSyncExternalStore(subscribeToStoragePersistence, getStoragePersistenceStatus)

  return (
    <section className={styles.backup} aria-labelledby="storage-persistence-title">
      <h2 id="storage-persistence-title">{t('storagePersistence.title')}</h2>
      <p role={status === 'error' ? 'alert' : 'status'}>{t(`storagePersistence.${status}`)}</p>
      <p>{t('storagePersistence.backupReminder')}</p>
      {(status === 'bestEffort' || status === 'error') && (
        <button type="button" onClick={() => { void requestStoragePersistence() }}>{t('storagePersistence.retry')}</button>
      )}
    </section>
  )
}
