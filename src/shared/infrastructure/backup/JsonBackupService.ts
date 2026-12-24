import type { AccountRecord, BudgetRecord, IncomeRecord, ObligationRecord, SettingRecord, TransactionRecord } from '../persistence/records'
import type { BackupData, BackupStore } from './BackupStore'

export class InvalidBackupError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'InvalidBackupError'
  }
}

function object(value: unknown, keys: string[]): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new InvalidBackupError('Expected object')
  const record = value as Record<string, unknown>
  if (Object.keys(record).some((key) => !keys.includes(key))) throw new InvalidBackupError('Unexpected field')
  return record
}

function text(value: unknown): string {
  if (typeof value !== 'string') throw new InvalidBackupError('Expected string')
  return value
}

function integer(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) throw new InvalidBackupError('Expected safe integer')
  return value
}

function list<T>(value: unknown, parse: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) throw new InvalidBackupError('Expected array')
  return value.map(parse)
}

function account(value: unknown): AccountRecord {
  const record = object(value, ['id', 'name', 'status', 'allocation', 'role'])
  const allocation = object(record.allocation, ['kind', 'limitCents'])
  if (record.status !== 'ACTIVE' && record.status !== 'ARCHIVED') throw new InvalidBackupError('Invalid account status')
  if ('role' in record && record.role !== 'SAVINGS') throw new InvalidBackupError('Invalid account role')
  if (allocation.kind !== 'CAPPED' && allocation.kind !== 'RESIDUAL') throw new InvalidBackupError('Invalid account allocation')
  if (allocation.kind === 'RESIDUAL' && 'limitCents' in allocation) throw new InvalidBackupError('Invalid residual allocation')
  return {
    id: text(record.id), name: text(record.name), status: record.status,
    allocation: allocation.kind === 'CAPPED' ? { kind: 'CAPPED', limitCents: integer(allocation.limitCents) } : { kind: 'RESIDUAL' },
    ...(record.role === 'SAVINGS' ? { role: 'SAVINGS' as const } : {}),
  }
}

function income(value: unknown): IncomeRecord {
  const record = object(value, ['id', 'name', 'amountCents'])
  return { id: text(record.id), name: text(record.name), amountCents: integer(record.amountCents) }
}

function obligation(value: unknown): ObligationRecord {
  const record = object(value, ['id', 'name', 'monthlyAmountCents', 'schedule', 'settlementStatus'])
  const schedule = object(record.schedule, ['kind', 'remainingPayments'])
  if (record.settlementStatus !== 'PENDING' && record.settlementStatus !== 'PAID') throw new InvalidBackupError('Invalid settlement status')
  if (schedule.kind !== 'RECURRING' && schedule.kind !== 'INSTALLMENT') throw new InvalidBackupError('Invalid schedule')
  if (schedule.kind === 'RECURRING' && 'remainingPayments' in schedule) throw new InvalidBackupError('Invalid recurring schedule')
  return {
    id: text(record.id), name: text(record.name), monthlyAmountCents: integer(record.monthlyAmountCents),
    settlementStatus: record.settlementStatus,
    schedule: schedule.kind === 'RECURRING' ? { kind: 'RECURRING' } : { kind: 'INSTALLMENT', remainingPayments: integer(schedule.remainingPayments) },
  }
}

function budget(value: unknown): BudgetRecord {
  const record = object(value, ['periodKey', 'state', 'incomes', 'obligations', 'accounts', 'surplusCents', 'closedAtIso'])
  if (record.state !== 'OPEN' && record.state !== 'CLOSED') throw new InvalidBackupError('Invalid budget state')
  if (record.closedAtIso !== null && typeof record.closedAtIso !== 'string') throw new InvalidBackupError('Invalid closing date')
  return {
    periodKey: text(record.periodKey), state: record.state, incomes: list(record.incomes, income),
    obligations: list(record.obligations, obligation), accounts: list(record.accounts, account),
    surplusCents: integer(record.surplusCents), closedAtIso: record.closedAtIso === null ? null : text(record.closedAtIso),
  }
}

function transaction(value: unknown): TransactionRecord {
  const record = object(value, ['id', 'amountCents', 'accountId', 'periodKey', 'bookedAtIso', 'description'])
  return {
    id: text(record.id), amountCents: integer(record.amountCents), accountId: text(record.accountId),
    periodKey: text(record.periodKey), bookedAtIso: text(record.bookedAtIso), description: text(record.description),
  }
}

function setting(value: unknown): SettingRecord {
  const record = object(value, ['key', 'value'])
  if (record.key !== 'bankBuffer' && record.key !== 'theme' && record.key !== 'locale' && record.key !== 'accountOrder') throw new InvalidBackupError('Invalid setting key')
  return { key: record.key, value: text(record.value) }
}

function parse(json: string): BackupData {
  let value: unknown
  try {
    value = JSON.parse(json)
  } catch {
    throw new InvalidBackupError('Invalid JSON')
  }
  const root = object(value, ['format', 'version', 'data'])
  if (root.format !== 'your-accounts-in-order' || root.version !== 1) throw new InvalidBackupError('Unsupported backup format')
  const data = object(root.data, ['budgets', 'accounts', 'transactions', 'settings'])
  return {
    budgets: list(data.budgets, budget),
    accounts: list(data.accounts, account),
    transactions: list(data.transactions, transaction),
    settings: list(data.settings, setting),
  }
}

export class JsonBackupService {
  constructor(private readonly store: BackupStore, private readonly validate: (data: BackupData) => void) {}

  async export(): Promise<string> {
    const data = await this.store.read()
    const json = JSON.stringify({ format: 'your-accounts-in-order', version: 1, data }, null, 2)
    this.validate(parse(json))
    return json
  }

  async restore(json: string): Promise<void> {
    const data = parse(json)
    this.validate(data)
    await this.store.replace(data)
  }
}
