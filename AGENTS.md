# Reglas de desarrollo

1. Todo el negocio vive en `src/budgeting`, `src/expenses`, `src/analytics` y el kernel `src/shared`.
2. `Account` significa siempre cuenta presupuestaria virtual. Para cuentas reales usa `BankBuffer`, `ExpectedBankBalance` o `BankReconciliation`.
3. No hay aritmética financiera en `*/ui`. Los cálculos viven en dominio o aplicación.
4. Usa `Money` para dinero y objetos/uniones discriminadas para estados con comportamiento distinto.
5. Sin Tailwind. Los estilos usan `*.module.css` y `shared/ui/styles/tokens.css`.
6. Solo dominio, infraestructura y application pueden hablar con Dexie según las capas permitidas.
7. `analytics` es un modelo de solo lectura.
8. Todo texto visible usa i18next y toda navegación usa las rutas localizadas tipadas.
9. La UI no importa infraestructura ni react-router/i18next directamente desde dominio.
