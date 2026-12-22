import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import boundaries from 'eslint-plugin-boundaries'

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { ecmaVersion: 2023, globals: globals.browser },
    plugins: { boundaries },
    settings: {
      'boundaries/elements': [
        { type: 'module-domain', pattern: 'src/{budgeting,expenses,analytics}/domain/*', capture: ['module'] },
        { type: 'module-application', pattern: 'src/{budgeting,expenses,analytics}/application/*', capture: ['module'] },
        { type: 'module-infrastructure', pattern: 'src/{budgeting,expenses,analytics}/infrastructure/*', capture: ['module'] },
        { type: 'module-ui', pattern: 'src/{budgeting,expenses,analytics}/ui/*', capture: ['module'] },
        { type: 'shared-domain', pattern: 'src/shared/domain/*' },
        { type: 'shared-infrastructure', pattern: 'src/shared/infrastructure/*' },
        { type: 'shared-ui', pattern: 'src/shared/ui/*' },
        { type: 'app', pattern: 'src/app/*' },
      ],
    },
    rules: {
      'boundaries/dependencies': ['error', {
        default: 'disallow',
        policies: [
          { from: { element: { type: 'shared-domain' } }, allow: { to: { element: { type: 'shared-domain' } } } },
          { from: { element: { type: 'module-domain' } }, allow: { to: { element: { types: ['shared-domain', 'module-domain'] } } } },
          { from: { element: { type: 'module-application' } }, allow: { to: { element: { types: ['shared-domain', 'module-domain', 'module-application', 'module-api'] } } } },
          { from: { element: { type: 'shared-infrastructure' } }, allow: { to: { element: { types: ['shared-domain', 'shared-infrastructure'] } } } },
          { from: { element: { type: 'module-infrastructure' } }, allow: { to: { element: { types: ['shared-domain', 'shared-infrastructure', 'module-domain', 'module-infrastructure'] } } } },
          { from: { element: { type: 'shared-ui' } }, allow: { to: { element: { types: ['shared-domain', 'shared-ui'] } } } },
          { from: { element: { type: 'module-ui' } }, allow: { to: { element: { types: ['shared-domain', 'shared-ui', 'module-domain', 'module-application', 'module-ui', 'module-api'] } } } },
          { from: { element: { type: 'app' } }, allow: { to: { element: { types: ['shared-domain', 'shared-infrastructure', 'shared-ui', 'module-domain', 'module-application', 'module-infrastructure', 'module-ui', 'module-api', 'app'] } } } },
        ],
      }],
    },
  },
)
