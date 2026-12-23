import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import boundaries from 'eslint-plugin-boundaries'

const modules = ['budgeting', 'expenses', 'analytics']

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { ecmaVersion: 2023, globals: globals.browser },
    plugins: { boundaries },
    settings: {
      'import/resolver': { node: { extensions: ['.js', '.jsx', '.ts', '.tsx', '.json'] } },
      'boundaries/elements': [
        { type: 'shared-domain', pattern: 'src/shared/domain' },
        { type: 'shared-infrastructure', pattern: 'src/shared/infrastructure' },
        { type: 'shared-ui', pattern: 'src/shared/ui' },
        { type: 'module-domain', pattern: 'src/*/domain', capture: ['module'] },
        { type: 'module-application', pattern: 'src/*/application', capture: ['module'] },
        { type: 'module-infrastructure', pattern: 'src/*/infrastructure', capture: ['module'] },
        { type: 'module-ui', pattern: 'src/*/ui', capture: ['module'] },
        { type: 'app', pattern: 'src/app' },
      ],
    },
    rules: {
      'boundaries/dependencies': ['error', {
        default: 'disallow',
        policies: [
          { from: { element: { type: 'shared-domain' } }, allow: { to: { element: { type: 'shared-domain' } } } },
          { from: { element: { type: 'module-domain' } }, allow: { to: { element: { type: 'shared-domain' } } } },
          ...modules.map((module) => ({
            from: { element: { type: 'module-domain', captured: { module } } },
            allow: { to: { element: { type: 'module-domain', captured: { module } } } },
          })),
          { from: { element: { type: 'module-application' } }, allow: { to: { element: { types: ['shared-domain', 'module-domain'] } } } },
          ...modules.map((module) => ({
            from: { element: { type: 'module-application', captured: { module } } },
            allow: { to: { element: { type: 'module-application', captured: { module } } } },
          })),
          { from: { element: { type: 'shared-infrastructure' } }, allow: { to: { element: { types: ['shared-domain', 'shared-infrastructure'] } } } },
          { from: { element: { type: 'module-infrastructure' } }, allow: { to: { element: { types: ['shared-domain', 'shared-infrastructure', 'module-domain', 'module-infrastructure'] } } } },
          ...modules.map((module) => ({
            from: { element: { type: 'module-infrastructure', captured: { module } } },
            allow: { to: { element: { type: 'module-application', captured: { module } } }, dependency: { kind: 'type' } },
          })),
          { from: { element: { type: 'shared-ui' } }, allow: { to: { element: { types: ['shared-domain', 'shared-ui'] } } } },
          { from: { element: { type: 'module-ui' } }, allow: { to: { element: { types: ['shared-domain', 'shared-ui', 'module-domain', 'module-application', 'module-ui', 'module-api'] } } } },
          { from: { element: { type: 'app' } }, allow: { to: { element: { types: ['shared-domain', 'shared-infrastructure', 'shared-ui', 'module-domain', 'module-application', 'module-infrastructure', 'module-ui', 'module-api', 'app'] } } } },
        ],
      }],
    },
  },
  {
    files: ['src/{shared,budgeting,expenses,analytics}/domain/**/*.{ts,tsx}'],
    ignores: ['**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'sessionStorage', 'navigator', 'indexedDB', 'fetch', 'console', 'crypto'],
      'no-restricted-imports': ['error', { patterns: [{ regex: '^(?!\\.{1,2}/).+', message: 'Domain dependencies must be local domain code.' }] }],
      'no-restricted-syntax': ['error',
        { selector: 'NewExpression[callee.name="Date"][arguments.length=0]', message: 'Pass the current time into the domain.' },
        { selector: 'CallExpression[callee.name="Date"]', message: 'Pass the current time into the domain.' },
        { selector: 'CallExpression[callee.object.name="Date"][callee.property.name="now"]', message: 'Pass the current time into the domain.' },
        { selector: 'CallExpression[callee.object.name="Math"][callee.property.name="random"]', message: 'Pass randomness into the domain.' },
      ],
    },
  },
  {
    files: ['src/**/*.test.{ts,tsx}'],
    rules: { 'boundaries/dependencies': 'off' },
  },
)
