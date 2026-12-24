export interface AccountRecord {
  id: string
  name: string
  allocation: { kind: 'CAPPED'; limitCents: number } | { kind: 'RESIDUAL' }
  status: 'ACTIVE' | 'ARCHIVED'
  role?: 'SAVINGS'
}

export interface IncomeRecord {
  id: string
  name: string
  amountCents: number
}

export interface ObligationRecord {
  id: string
  name: string
  monthlyAmountCents: number
  schedule: { kind: 'RECURRING' } | { kind: 'INSTALLMENT'; remainingPayments: number }
  settlementStatus: 'PENDING' | 'PAID'
}

export interface BudgetRecord {
  periodKey: string
  state: 'OPEN' | 'CLOSED'
  incomes: IncomeRecord[]
  obligations: ObligationRecord[]
  accounts: AccountRecord[]
  surplusCents: number
  closedAtIso: string | null
}

export interface TransactionRecord {
  id: string
  amountCents: number
  accountId: string
  periodKey: string
  bookedAtIso: string
  description: string
}

export interface SettingRecord {
  key: 'bankBuffer' | 'theme' | 'locale' | 'accountOrder'
  value: string
}
