import type { BackupData, BackupStore } from './BackupStore'

export class InMemoryBackupStore implements BackupStore {
  private data: BackupData = { budgets: [], accounts: [], transactions: [], settings: [] }

  async read(): Promise<BackupData> {
    return structuredClone(this.data)
  }

  async replace(data: BackupData): Promise<void> {
    this.data = structuredClone(data)
  }
}
