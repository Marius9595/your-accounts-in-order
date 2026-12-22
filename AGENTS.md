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

## Diseño y pruebas

10. Mantener el dominio puro: determinista, sin IO, asincronía, fechas globales, logging, estado global ni infraestructura.
11. Las dependencias externas y el reloj se pasan explícitamente; los casos de uso validan en la frontera y orquestan efectos.
12. Las validaciones del dominio viven en métodos de factoría y métodos públicos mutables. Los constructores privados solo ensamblan objetos ya válidos y no lanzan excepciones.
13. Los tests programadores usan caja negra sobre requisitos funcionales y ejecutan en milisegundos, sin mocks acoplados a algoritmos.
14. Separar visualmente Arrange, Act y Assert con una línea en blanco. Los dobles de test deben implementar roles en compartida con implementaciones reales.
15. Cuando exista una prueba sobre un puerto, compartir la suite entre fake e implementación real para verificar el rol.
