import { describe, expect, it } from 'vitest'
import { AccountOrder } from './AccountOrder'

describe('AccountOrder', () => {
  it('places the chosen accounts first and keeps the rest in their original order', () => {
    const order = AccountOrder.of(['c', 'missing', 'a'])

    const arranged = order.arrange(['a', 'b', 'c', 'd'], (id) => id)

    expect(arranged).toEqual(['c', 'a', 'b', 'd'])
  })

  it('rejects repeated or empty account ids', () => {
    expect(() => AccountOrder.of(['a', 'a'])).toThrow(RangeError)
    expect(() => AccountOrder.of([' '])).toThrow(RangeError)
  })
})
