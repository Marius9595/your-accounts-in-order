import { describe, expect, it } from 'vitest'
import { Money } from '../../domain/Money'
import { toCsv } from './CsvExporter'

describe('CSV spreadsheet safety', () => {
  it('escapes text that could be interpreted as a formula while retaining numeric negatives', () => {
    const rows = [
      ['+1', '-1', '@name', '  =1+1', '\ttext', '\rtext', '\ntext', '\uFF1D1+1', Money.fromCents(-123)],
    ]

    const csv = toCsv([], rows, 'en')

    expect(csv).toBe('\uFEFF\r\n"\'+1","\'-1","\'@name","\'  =1+1","\'\ttext","\'\rtext","\'\ntext","\'\uFF1D1+1",-1.23\r\n')
  })
})
