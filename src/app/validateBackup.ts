import { accountFromRecord, closedBudgetFromRecord, openBudgetFromRecord } from '../budgeting/infrastructure/budgetMapper'
import { parseAccountOrder } from '../budgeting/infrastructure/DexieAccountOrderRepository'
import { OpenBudget } from '../budgeting/domain/OpenBudget'
import { transactionFromRecord } from '../expenses/infrastructure/expenseMapper'
import { Money } from '../shared/domain/Money'
import type { BackupData } from '../shared/infrastructure/backup/BackupStore'
import { InvalidBackupError } from '../shared/infrastructure/backup/JsonBackupService'
import type { AccountRecord } from '../shared/infrastructure/persistence/records'

function unique(values: string[], label: string) {
  if (new Set(values).size !== values.length) throw new InvalidBackupError(`Duplicate ${label}`)
}

function validDate(value: string) {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime()) || date.toISOString() !== value) throw new InvalidBackupError('Invalid date')
}

function sameAccount(left: AccountRecord, right: AccountRecord): boolean {
  return left.id === right.id && left.name === right.name && left.status === right.status
    && left.role === right.role
    && left.allocation.kind === right.allocation.kind
    && (left.allocation.kind !== 'CAPPED' || (right.allocation.kind === 'CAPPED' && left.allocation.limitCents === right.allocation.limitCents))
}

export function validateBackup(data: BackupData): void {
  try {
    validateData(data)
  } catch (cause: unknown) {
    if (cause instanceof RangeError) throw new InvalidBackupError(cause.message)
    throw cause
  }
}

function validateData(data: BackupData): void {
  unique(data.budgets.map((item) => item.periodKey), 'budget')
  unique(data.accounts.map((item) => item.id), 'account')
  unique(data.transactions.map((item) => item.id), 'transaction')
  unique(data.settings.map((item) => item.key), 'setting')

  const catalog = new Map(data.accounts.map((account) => [account.id, account]))
  const savings = data.accounts.filter((account) => account.role === 'SAVINGS')
  if (savings.length > 1 || (data.budgets.length > 0 && savings.length !== 1)) {
    throw new InvalidBackupError('Expected one savings account in catalog')
  }
  for (const account of data.accounts) {
    if (account.allocation.kind === 'RESIDUAL' && account.status !== 'ACTIVE') throw new InvalidBackupError('Archived residual account')
    accountFromRecord(account)
  }
  if (data.budgets.length > 0 && data.accounts.filter((account) => account.allocation.kind === 'RESIDUAL').length !== 1) {
    throw new InvalidBackupError('Expected one residual account in catalog')
  }
  const open = data.budgets.filter((budget) => budget.state === 'OPEN')
  if (open.length > 1 || (data.budgets.length > 0 && open.length !== 1)) throw new InvalidBackupError('Expected one open budget')
  if (data.budgets.length === 0 && (data.accounts.length > 0 || data.transactions.length > 0)) throw new InvalidBackupError('Missing budget')

  const budgets = new Map(data.budgets.map((budget) => [budget.periodKey, budget]))
  for (const budget of data.budgets) {
    unique(budget.incomes.map((item) => item.id), 'income')
    unique(budget.obligations.map((item) => item.id), 'obligation')
    unique(budget.accounts.map((item) => item.id), 'budget account')
    if (budget.accounts.filter((account) => account.role === 'SAVINGS').length !== 1) {
      throw new InvalidBackupError('Expected one savings account in budget')
    }
    for (const account of budget.accounts) {
      const current = catalog.get(account.id)
      if (!current || current.allocation.kind !== account.allocation.kind || current.role !== account.role) throw new InvalidBackupError('Unknown budget account')
      if (account.allocation.kind === 'RESIDUAL' && account.status !== 'ACTIVE') throw new InvalidBackupError('Archived residual account')
      if (budget.state === 'OPEN' && !sameAccount(account, current)) throw new InvalidBackupError('Open account differs from catalog')
    }
    if (budget.state === 'OPEN') {
      if (budget.closedAtIso !== null || budget.surplusCents !== 0) throw new InvalidBackupError('Invalid open budget')
      openBudgetFromRecord(budget)
      if (data.accounts.some((account) => account.status === 'ACTIVE' && !budget.accounts.some((item) => item.id === account.id))) {
        throw new InvalidBackupError('Active account missing from open budget')
      }
    } else {
      if (!budget.closedAtIso || !open[0] || budget.periodKey >= open[0].periodKey) throw new InvalidBackupError('Invalid closed budget')
      validDate(budget.closedAtIso)
      const closed = closedBudgetFromRecord(budget)
      OpenBudget.create(closed.period, closed.incomes, closed.obligations, closed.accounts)
    }
  }

  for (const record of data.transactions) {
    validDate(record.bookedAtIso)
    const transaction = transactionFromRecord(record)
    const budget = budgets.get(record.periodKey)
    if (!budget || !budget.accounts.some((account) => account.id === transaction.accountId)) throw new InvalidBackupError('Transaction references missing budget account')
  }

  for (const record of data.budgets) {
    const snapshot = record.state === 'OPEN'
      ? openBudgetFromRecord(record)
      : (() => {
          const closed = closedBudgetFromRecord(record)
          return OpenBudget.create(closed.period, closed.incomes, closed.obligations, closed.accounts)
        })()
    const transactions = data.transactions.filter((item) => item.periodKey === record.periodKey).map(transactionFromRecord)
    snapshot.totalIncome()
    snapshot.totalFixedObligations()
    snapshot.totalPendingPayments()
    snapshot.paidObligations()
    snapshot.residualAllocation()
    for (const account of snapshot.accounts) snapshot.accountBalance(account.id, transactions)
    const available = snapshot.availableNow(transactions)
    if (record.state === 'CLOSED' && available.cents !== record.surplusCents) throw new InvalidBackupError('Incorrect closed surplus')
  }

  for (const item of data.settings) {
    if (item.key === 'bankBuffer') {
      if (!/^-?\d+$/.test(item.value)) throw new InvalidBackupError('Invalid bank buffer')
      Money.fromCents(Number(item.value))
    }
    if (item.key === 'locale' && item.value !== 'es' && item.value !== 'en') throw new InvalidBackupError('Invalid locale')
    if (item.key === 'theme' && !['system', 'light', 'dark'].includes(item.value)) throw new InvalidBackupError('Invalid theme')
    if (item.key === 'accountOrder') {
      try {
        parseAccountOrder(item.value)
      } catch {
        throw new InvalidBackupError('Invalid account order')
      }
    }
  }
}
