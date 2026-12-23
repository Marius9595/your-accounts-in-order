# Engineering guidelines

## Pure domain

The domain must remain deterministic and free of side effects. It must not access databases, network services, browser APIs, logging, clocks, random sources or global mutable state.

External information is passed explicitly to domain methods or application services. Infrastructure and IO stay in the imperative shell.

## Validation and construction

Validation belongs to public factory methods and public operations, not private constructors. Private constructors only assemble an already valid object.

Domain objects expose behavior and discriminated states instead of boolean flags or text status strings.

## Architecture boundaries

ESLint resolves TypeScript imports and enforces layer dependencies on production
files. A domain can use its own domain and the shared domain, but not another
module's domain. Application services can read domain contracts from other
modules, but cannot import another module's application services. Infrastructure
may import type-only application ports from its own module. Tests may compose
adapters and services across layers. `architecture.test.ts` checks representative
permitted and forbidden imports so a broken resolver or classifier is detected.
Domain lint rules additionally reject package imports, common browser globals,
logging, random numbers and implicit access to the current time. They are
guardrails rather than a proof that every domain operation is pure.

## Testing

Use programmer tests for functional requirements: fast, deterministic and written as Arrange / Act / Assert.

Separate Arrange, Act and Assert with blank lines in Vitest tests. Prefer fake implementations of application ports for the fast feedback loop and share role-contract suites across fakes and real adapters when infrastructure is added.

Run `npm test` for fast programmer feedback using in-memory repositories. Run
`npm run test:integration` to execute the same repository contracts against
both in-memory and Dexie implementations. Dexie tests use `fake-indexeddb`;
they exercise the adapter API, but do not replace tests in a real browser.
Each contract test creates and cleans up its own isolated repository.

Avoid mocks that assert internal algorithm calls. Test observable behavior and functional outcomes.

References:

- https://leanmind.es/es/blog/como-mantener-un-desarrollo-con-tdd-rapido-y-eficaz-para-cumplir-los-requisitos-funcionales
- https://www.mario-pinto-miranda.dev/blog/posts/manten-puro-el-dominio
