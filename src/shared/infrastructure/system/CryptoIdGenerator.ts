import type { IdGenerator } from '../../domain/IdGenerator'

export class CryptoIdGenerator implements IdGenerator {
  generate(): string {
    return globalThis.crypto.randomUUID()
  }
}
