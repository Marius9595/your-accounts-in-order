# Changelog

Todos los cambios relevantes del proyecto se documentan en este archivo. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa [versionado semántico](https://semver.org/lang/es/).

All notable changes to this project are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-12-24

Primera versión pública de «Mis Cuentas Claras» (en inglés, «My Accounts in Order»). / First public release of “Mis Cuentas Claras” (“My Accounts in Order” in English).

### Añadido / Added

#### Presupuesto / Budgeting

- Presupuestos mensuales de base cero con cuentas virtuales, ingresos, compromisos y gastos. El cierre de mes es atómico.\
  Monthly zero-based budgets with virtual accounts, income, commitments and expenses. Month closing is atomic.
- Edición masiva y ordenación de cuentas.\
  Bulk editing and ordering of accounts.
- Cuenta protegida de ahorro intencional en cada presupuesto abierto: empieza en 0 €, admite gastos y mantiene su asignación al abrir el mes siguiente. La asignación expresa una intención, no ahorro real.\
  Protected intentional savings account in each open budget: it starts at €0, accepts expenses, and carries its allocation into the next month. Its allocation expresses an intention, not actual savings.
- Barras de progreso en Cuentas con el gasto frente a la asignación. Con asignación cero o negativa se muestran los importes sin calcular un porcentaje.\
  Account progress bars showing spending against the allocation. For zero or negative allocations, amounts are shown without calculating a percentage.
- Consulta de meses cerrados en modo de solo lectura. El saldo bancario histórico no se muestra porque el colchón bancario no se guarda por mes.\
  Read-only view of closed months. Historical bank balances are not shown because the bank buffer is not stored per month.

#### Conciliación bancaria / Bank reconciliation

- Saldo bancario esperado para compararlo manualmente con el del banco, con un colchón fijo bancario configurable en Ajustes que se incluye en el saldo esperado y en las copias JSON sin alterar el presupuesto disponible.\
  Expected bank balance to compare manually with your bank's balance, with a fixed bank buffer configurable in Settings that is included in the expected balance and JSON backups without changing the available budget.

#### Histórico / History

- Evolución del ahorro con un gráfico y una tabla accesible. Usa exclusivamente el excedente cerrado, sin sumar la asignación de ahorro. La tasa divide ese excedente entre los ingresos del mes, conserva los déficits y no se calcula cuando los ingresos son cero.\
  Savings evolution in a chart and an accessible table. It uses only the closed surplus, without adding the savings allocation. The rate divides that surplus by the month's income, retains deficits, and is unavailable when income is zero.
- Calibrador de cuentas: compara la asignación del mes abierto con el gasto medio de los últimos 3, 6 o 12 meses naturales cerrados. Usa solo meses donde la cuenta figura activa en el snapshot, incluidos los meses sin gasto; indica cuántos se utilizaron y redondea la media al céntimo.\
  Account calibrator: compares the open month's allocation against average spending over the last 3, 6 or 12 closed calendar months. Only months where the account is active in the snapshot are counted, including months with no spending; the result includes the number used and rounds the average to the nearest cent.
- Radar de liquidez: proyecta el primer mes en que desaparece cada cuota y agrupa la liquidez liberada por mes. Cuenta la cuota del mes abierto entre las restantes, esté pagada o pendiente, y presupone cierres sucesivos e ingresos y compromisos recurrentes constantes: es una proyección, no un saldo bancario ni una garantía de pago.\
  Liquidity radar: projects the first month after each installment ends and groups the monthly liquidity released. It counts the open month's installment among the remaining payments, whether paid or pending, and assumes successive closings and constant income and recurring commitments: it is a projection, not a bank balance or payment guarantee.
- Ritmo de gasto: compara el gasto hasta el día local actual con el disponible inicial del mes y con la media de porcentajes de los últimos 3, 6 o 12 meses naturales cerrados. En meses más cortos usa su último día; excluye los meses con disponible inicial no positivo e indica cuántos se utilizaron o excluyeron. No calcula el porcentaje actual si su base no es positiva ni si el mes abierto no coincide con el mes natural.\
  Spending pace: compares spending through the current local day against the month's initial disposable income and the mean of monthly percentages over the last 3, 6 or 12 closed calendar months. For shorter months it uses their last day; months with non-positive initial disposable income are excluded, and the result reports counts used and excluded. It does not calculate the current percentage when its base is non-positive or the open budget is not the current calendar month.

#### Datos y privacidad / Data and privacy

- Almacenamiento local en IndexedDB, sin servidor de datos.\
  Local storage in IndexedDB, with no data server.
- Exportación y restauración de copias JSON (formato v1) desde Ajustes, con esquema y ejemplo descargables. El idioma y el tema no forman parte de la copia. La recuperación íntegra tras borrar la base de datos se ha comprobado en un navegador de escritorio aislado.\
  Export and restore of JSON backups (v1 format) from Settings, with a downloadable schema and example. Language and theme are not part of the backup. Complete recovery after deleting the database has been verified in an isolated desktop browser.
- [Guía de importación](docs/importing-data.md) desde hojas de cálculo, con un prompt para que una IA haga la conversión.\
  [Import guide](docs/importing-data.md) from spreadsheets, with a prompt for an AI assistant to do the conversion.
- CSV independientes de gastos y resúmenes mensuales en UTF-8, con separador y decimal según el idioma y los nombres históricos de las cuentas. Los textos que podrían interpretarse como fórmulas se preceden de un apóstrofo. Los importes se exportan con precisión de céntimos, aunque Excel puede redondear números de más de 15 dígitos significativos.\
  Separate expense and monthly summary CSV files in UTF-8, with language-specific separators and decimals and historical account names. Text that could be interpreted as a formula is prefixed with an apostrophe. Amounts are exported to exact cents, although Excel may round numbers exceeding 15 significant digits.
- Estado del almacenamiento persistente en Ajustes, con opción de reintentar la solicitud. No sustituye las copias de seguridad.\
  Persistent storage status in Settings, with an option to retry the request. It is not a substitute for backups.

#### Experiencia / Experience

- Modo demo con datos ficticios en una base IndexedDB separada y un recorrido guiado. «Salir de la demo» elimina esa base sin tocar los datos personales.\
  Demo mode with fictional data in a separate IndexedDB database and a guided tour. “Exit demo” deletes that database without touching personal data.
- Interfaz Papel Editorial: papel claro con tinta azul y acentos coral, títulos con serifa y cifras monoespaciadas con fuentes del dispositivo, sin descargas de fuentes. Los textos cumplen el contraste AA en los temas claro y oscuro.\
  Editorial Paper interface: light paper with ink blue and coral accents, serif headings and monospaced figures with system fonts, without font downloads. Text meets AA contrast in both light and dark themes.
- Icono de una hoja de libro contable con una marca de verificación, con versiones adaptables para Android e iOS.\
  Icon of a ledger sheet with a check mark, with adaptive versions for Android and iOS.
- Navegación móvil con cuatro pestañas, la acción «Apuntar» gasto en el centro y Ajustes en la cabecera.\
  Mobile navigation with four tabs, the “Add” expense action in the middle and Settings in the header.
- Tema claro, oscuro o del sistema, guardado localmente y aplicado antes de mostrar la aplicación.\
  Light, dark or system theme, stored locally and applied before the app is displayed.
- Interfaz y rutas localizadas en español e inglés.\
  Interface and routes localized in Spanish and English.
- Versión de la aplicación y enlace a este changelog en Ajustes.\
  App version and a link to this changelog in Settings.

#### Plataforma / Platform

- PWA instalable con uso sin conexión tras la primera carga, comprobada en dispositivos móviles reales. Las actualizaciones se aplican al pulsar «Actualizar», que recarga la app.\
  Installable PWA usable offline after the first load, checked on real mobile devices. Updates apply when selecting “Update”, which reloads the app.
- Despliegue HTTPS en Vercel con enlaces directos localizados.\
  HTTPS deployment on Vercel with localized deep links.
- Integración continua con lint, comprobación de tipos, pruebas unitarias y de integración, y build.\
  Continuous integration with lint, type checking, unit and integration tests, and build.

[Unreleased]: https://github.com/Marius9595/your-accounts-in-order/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/Marius9595/your-accounts-in-order/releases/tag/v1.0.0
