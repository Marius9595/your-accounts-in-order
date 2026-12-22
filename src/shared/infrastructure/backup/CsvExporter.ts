import { Money } from '../../domain/Money'

type CsvCell = string | Money

function text(value: string): string {
  const safe = /^[\s]*[=+\-@\t\r\n\uFF1D\uFF0B\uFF0D\uFF20]/u.test(value) ? `'${value}` : value
  return `"${safe.replaceAll('"', '""')}"`
}

export function toCsv(headers: readonly string[], rows: readonly (readonly CsvCell[])[], locale: 'es' | 'en'): string {
  const delimiter = locale === 'es' ? ';' : ','
  const line = (cells: readonly CsvCell[]) => cells.map((cell) => {
    if (cell instanceof Money) {
      const decimal = cell.toDecimal()
      return locale === 'es' ? decimal.replace('.', ',') : decimal
    }
    return text(cell)
  }).join(delimiter)
  return `\uFEFF${[line(headers), ...rows.map(line)].join('\r\n')}\r\n`
}
