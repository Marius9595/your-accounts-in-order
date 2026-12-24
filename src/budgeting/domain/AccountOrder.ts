export class AccountOrder {
  private constructor(readonly ids: readonly string[]) {}

  static none(): AccountOrder {
    return new AccountOrder([])
  }

  static of(ids: readonly string[]): AccountOrder {
    if (ids.some((id) => id.trim() === '')) throw new RangeError('Account order ids cannot be empty')
    if (new Set(ids).size !== ids.length) throw new RangeError('Account order ids must be unique')
    return new AccountOrder([...ids])
  }

  arrange<T>(items: readonly T[], idOf: (item: T) => string): T[] {
    const rank = new Map(this.ids.map((id, index) => [id, index]))
    const position = (item: T) => rank.get(idOf(item)) ?? this.ids.length
    return items
      .map((item, index) => ({ item, index }))
      .sort((a, b) => position(a.item) - position(b.item) || a.index - b.index)
      .map(({ item }) => item)
  }
}
