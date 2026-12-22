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
  ) {}

  static capped(id: string, name: string, limit: Money, status: AccountStatus = 'ACTIVE'): Account {
    if (!id.trim()) throw new RangeError('Account id is required')
    if (!name.trim()) throw new RangeError('Account name is required')
    if (limit.isNegative()) throw new RangeError('Account limit must not be negative')
    return new Account(id, name, { kind: 'CAPPED', limit }, status)
  }

  static residual(id: string, name = 'Varios o imprevistos'): Account {
    if (!id.trim()) throw new RangeError('Account id is required')
    if (!name.trim()) throw new RangeError('Account name is required')
    return new Account(id, name, { kind: 'RESIDUAL' }, 'ACTIVE')
  }

  get isResidual(): boolean {
    return this.allocation.kind === 'RESIDUAL'
  }

  archive(): Account {
    if (this.isResidual) throw new Error('The residual account cannot be archived')
    return new Account(this.id, this.name, this.allocation, 'ARCHIVED')
  }

  reactivate(): Account {
    if (this.isResidual) return this
    return new Account(this.id, this.name, this.allocation, 'ACTIVE')
  }

  rename(name: string): Account {
    if (!name.trim()) throw new RangeError('Account name is required')
    return new Account(this.id, name, this.allocation, this.status)
  }

  withLimit(limit: Money): Account {
    if (this.allocation.kind !== 'CAPPED') throw new Error('Only capped accounts have a limit')
    if (limit.isNegative()) throw new RangeError('Account limit must not be negative')
    return new Account(this.id, this.name, { kind: 'CAPPED', limit }, this.status)
  }
}
