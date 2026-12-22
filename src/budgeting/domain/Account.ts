import { Money } from '../../shared/domain/Money'

export type AccountStatus = 'ACTIVE' | 'ARCHIVED'
export type AccountAllocation =
  | { kind: 'CAPPED'; limit: Money }
  | { kind: 'RESIDUAL' }

export class Account {
  private constructor(
    readonly id: string,
    readonly name: string,
    readonly allocation: AccountAllocation,
    readonly status: AccountStatus,
    readonly isSavings: boolean,
  ) {}

  static capped(id: string, name: string, limit: Money, status: AccountStatus = 'ACTIVE'): Account {
    if (!id.trim()) throw new RangeError('Account id is required')
    if (!name.trim()) throw new RangeError('Account name is required')
    if (limit.isNegative()) throw new RangeError('Account limit must not be negative')
    return new Account(id, name, { kind: 'CAPPED', limit }, status, false)
  }

  static savings(id: string, name: string, limit: Money): Account {
    const account = Account.capped(id, name, limit)
    return new Account(account.id, account.name, account.allocation, account.status, true)
  }

  static residual(id: string, name = 'Varios o imprevistos'): Account {
    if (!id.trim()) throw new RangeError('Account id is required')
    if (!name.trim()) throw new RangeError('Account name is required')
    return new Account(id, name, { kind: 'RESIDUAL' }, 'ACTIVE', false)
  }

  get isResidual(): boolean {
    return this.allocation.kind === 'RESIDUAL'
  }

  archive(): Account {
    if (this.isResidual) throw new Error('The residual account cannot be archived')
    if (this.isSavings) throw new Error('The savings account cannot be archived')
    return new Account(this.id, this.name, this.allocation, 'ARCHIVED', false)
  }

  reactivate(): Account {
    if (this.isResidual) return this
    return new Account(this.id, this.name, this.allocation, 'ACTIVE', this.isSavings)
  }

  rename(name: string): Account {
    if (!name.trim()) throw new RangeError('Account name is required')
    return new Account(this.id, name, this.allocation, this.status, this.isSavings)
  }

  withLimit(limit: Money): Account {
    if (this.allocation.kind !== 'CAPPED') throw new Error('Only capped accounts have a limit')
    if (limit.isNegative()) throw new RangeError('Account limit must not be negative')
    return new Account(this.id, this.name, { kind: 'CAPPED', limit }, this.status, this.isSavings)
  }
}
