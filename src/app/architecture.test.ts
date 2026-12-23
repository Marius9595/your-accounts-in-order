import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

describe('architecture boundaries', () => {
  it.each([
    ['analytics/application/GetBurnRate.ts', '../../budgeting/application/ManageAccounts', true],
    ['analytics/application/GetBurnRate.ts', '../../budgeting/infrastructure/DexieBudgetRepository', true],
    ['analytics/domain/BurnRateCalculator.ts', '../../budgeting/domain/Account', true],
    ['analytics/application/GetBurnRate.ts', '../../budgeting/domain/BudgetRepository', false],
    ['analytics/domain/BurnRateCalculator.ts', '../../shared/domain/Money', false],
    ['analytics/application/GetBurnRate.ts', '../domain/BurnRateCalculator', false],
  ])('checks %s importing %s', async (file, dependency, forbidden) => {
    const eslint = new ESLint()
    const code = `import * as dependency from '${dependency}'; void dependency`

    const [result] = await eslint.lintText(code, { filePath: `src/${file}` })

    expect(result.messages.some((message) => message.ruleId === 'boundaries/dependencies')).toBe(forbidden)
  })

  it.each([
    ['new Date()', 'no-restricted-syntax'],
    ['Date.now()', 'no-restricted-syntax'],
    ['Math.random()', 'no-restricted-syntax'],
    ['window.location', 'no-restricted-globals'],
    ["import 'dexie'", 'no-restricted-imports'],
  ])('rejects domain side effects: %s', async (code, rule) => {
    const eslint = new ESLint()

    const [result] = await eslint.lintText(code, { filePath: 'src/analytics/domain/BurnRateCalculator.ts' })

    expect(result.messages.some((message) => message.ruleId === rule)).toBe(true)
  })
})
