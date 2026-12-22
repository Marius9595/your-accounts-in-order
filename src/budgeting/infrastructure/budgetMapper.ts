import { FiscalMonth } from '../../shared/domain/FiscalMonth'
import { Money } from '../../shared/domain/Money'
import type { AccountRecord, BudgetRecord, IncomeRecord, ObligationRecord } from '../../shared/infrastructure/persistence/records'
import { Account } from '../domain/Account'
import { ClosedBudget } from '../domain/ClosedBudget'
import { FixedObligation } from '../domain/FixedObligation'
import { Income } from '../domain/Income'
import { OpenBudget } from '../domain/OpenBudget'

function incomeToRecord(income: Income): IncomeRecord {
  return { id: income.id, name: income.name, amountCents: income.amount.cents }
}

function incomeFromRecord(record: IncomeRecord): Income {
  return Income.create(record.id, record.name, Money.fromCents(record.amountCents))
}

function obligationToRecord(obligation: FixedObligation): ObligationRecord {
  return {
    id: obligation.id,
    name: obligation.name,
    monthlyAmountCents: obligation.monthlyAmount.cents,
    schedule: obligation.schedule,
    settlementStatus: obligation.settlementStatus,
  }
}

function obligationFromRecord(record: ObligationRecord): FixedObligation {
  if (record.schedule.kind === 'RECURRING') {
    return FixedObligation.recurring(
      record.id,
      record.name,
      Money.fromCents(record.monthlyAmountCents),
      record.settlementStatus,
    )
  }
  return FixedObligation.installment(
    record.id,
    record.name,
    Money.fromCents(record.monthlyAmountCents),
    record.schedule.remainingPayments,
    record.settlementStatus,
  )
}

export function accountToRecord(account: Account): AccountRecord {
  return {
    id: account.id,
    name: account.name,
    allocation: account.allocation.kind === 'CAPPED'
      ? { kind: 'CAPPED', limitCents: account.allocation.limit.cents }
      : { kind: 'RESIDUAL' },
    status: account.status,
    ...(account.isSavings ? { role: 'SAVINGS' as const } : {}),
  }
}

export function accountFromRecord(record: AccountRecord): Account {
  if (record.role === 'SAVINGS') {
    if (record.allocation.kind !== 'CAPPED' || record.status !== 'ACTIVE') {
      throw new RangeError('Invalid savings account')
    }
    return Account.savings(record.id, record.name, Money.fromCents(record.allocation.limitCents))
  }
  if (record.allocation.kind === 'RESIDUAL') {
    return Account.residual(record.id, record.name)
  }
  return Account.capped(
    record.id,
    record.name,
    Money.fromCents(record.allocation.limitCents),
    record.status,
  )
}

export function budgetToRecord(budget: OpenBudget | ClosedBudget): BudgetRecord {
  if (budget instanceof OpenBudget) {
    return {
      periodKey: budget.period.toKey(),
      state: 'OPEN',
      incomes: budget.incomes.map(incomeToRecord),
      obligations: budget.obligations.map(obligationToRecord),
      accounts: budget.accounts.map(accountToRecord),
      surplusCents: 0,
      closedAtIso: null,
    }
  }
  return {
    periodKey: budget.period.toKey(),
    state: 'CLOSED',
    incomes: budget.incomes.map(incomeToRecord),
    obligations: budget.obligations.map(obligationToRecord),
    accounts: budget.accounts.map(accountToRecord),
    surplusCents: budget.surplus.cents,
    closedAtIso: budget.closedAt.toISOString(),
  }
}

export function openBudgetFromRecord(record: BudgetRecord): OpenBudget {
  if (record.state !== 'OPEN') throw new RangeError(`Budget ${record.periodKey} is not open`)
  return OpenBudget.create(
    FiscalMonth.fromKey(record.periodKey),
    record.incomes.map(incomeFromRecord),
    record.obligations.map(obligationFromRecord),
    record.accounts.map(accountFromRecord),
  )
}

export function closedBudgetFromRecord(record: BudgetRecord): ClosedBudget {
  if (record.state !== 'CLOSED' || !record.closedAtIso) {
    throw new RangeError(`Budget ${record.periodKey} is not closed`)
  }
  return ClosedBudget.create(
    FiscalMonth.fromKey(record.periodKey),
    record.incomes.map(incomeFromRecord),
    record.obligations.map(obligationFromRecord),
    record.accounts.map(accountFromRecord),
    Money.fromCents(record.surplusCents),
    new Date(record.closedAtIso),
  )
}
