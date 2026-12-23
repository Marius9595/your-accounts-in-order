# Your Accounts in Order

Aplicación PWA local-first para presupuestos mensuales basados en cuentas virtuales. Español e inglés desde el primer día.

A local-first PWA for monthly zero-based budgeting, with Spanish and English support.

## Desarrollo / Development

Con Node.js 24: `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`,
`npm run test:integration` y `npm run build`. GitHub Actions ejecuta estas
comprobaciones en cada push y pull request.

With Node.js 24: run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`,
`npm run test:integration` and `npm run build`. GitHub Actions runs these checks
on every push and pull request.

## Modo demo / Demo mode

En una instalación sin presupuesto, Cuentas ofrece una demo opcional con datos
ficticios. Se guarda en una base IndexedDB separada y permanece al recargar la
misma pestaña. «Salir de la demo» pide confirmación y elimina esa base sin tocar
los datos personales. Si se cierra la pestaña sin salir, el navegador puede
conservar la base de ejemplo; las pestañas duplicadas pueden compartirla, por lo
que salir en una afecta a las demás.

On an installation without a budget, Accounts offers an optional demo with
fictional data. It uses a separate IndexedDB database and survives a reload in
the same tab. “Exit demo” asks for confirmation and deletes that database without
touching personal data. Closing the tab without exiting may leave the example
database in browser storage; duplicated tabs can share it, so exiting in one
affects the others.

## Estado actual / Current status

El panel permite gestionar presupuestos, cuentas, ingresos, compromisos y gastos. El cierre es atómico. Desde Ajustes se pueden exportar y restaurar copias JSON de los datos financieros; se recomienda guardarlas fuera del dispositivo, ya que contienen datos sin cifrar. El idioma y tema del navegador no forman parte de la copia. También se pueden descargar CSV independientes para gastos y resúmenes mensuales: usan UTF-8, separador y decimal según el idioma, y los nombres históricos de las cuentas. Los CSV no sirven para restaurar datos. Quedan pendientes otras verificaciones del hito 4; la aplicación aún no está lista para uso financiero real.

The app manages budgets, accounts, income, commitments and expenses. Closing is atomic. Settings can export and restore JSON backups of financial data; store them safely outside the device because they are unencrypted. Browser language and theme are not part of the backup. Separate expense and monthly summary CSV files use UTF-8, language-specific separators and decimals, and historical account names. CSV files cannot restore data. Further milestone 4 checks are still pending, so the app is not yet ready for real financial use.

En Ajustes se puede configurar el colchón fijo bancario, incluido en el saldo esperado y en las copias JSON, sin alterar el presupuesto disponible.

Settings also supports a fixed bank buffer, included in the expected bank balance and JSON backups without changing the available budget.

En Cuentas se pueden consultar los meses cerrados en modo de solo lectura. El saldo bancario histórico no se muestra porque el colchón bancario no se guarda por mes.

Accounts can display closed months read-only. Historical bank balances are not shown because the bank buffer is not stored per month.

Las barras de Cuentas muestran el gasto frente a la asignación. Con asignación cero o negativa se muestran los importes sin calcular un porcentaje.

Account progress bars show spending against the allocation. For zero or negative allocations, amounts are shown without calculating a percentage.

Cada presupuesto abierto tiene una cuenta protegida de ahorro intencional: empieza en 0 €, admite gastos y mantiene su asignación al abrir el mes siguiente. La asignación expresa una intención, no ahorro real.

Each open budget has a protected intentional savings account: it starts at €0, accepts expenses, and carries its allocation into the next month. Its allocation expresses an intention, not actual savings.

Histórico muestra la evolución del ahorro con un gráfico y una tabla accesible. Usa exclusivamente el excedente cerrado; no suma la asignación de ahorro. La tasa divide ese excedente entre los ingresos del mes, conserva los déficits y no se calcula cuando los ingresos son cero.

History shows savings evolution in a chart and an accessible table. It uses only the closed surplus; it does not add the savings allocation. The rate divides that surplus by the month's income, retains deficits, and is unavailable when income is zero.

Tras la primera carga online, la aplicación puede abrirse y guardar datos sin conexión. Cuando haya una actualización, guarde primero los cambios pendientes en todas las pestañas: al pulsar «Actualizar» la aplicación se recarga. El almacenamiento del navegador puede eliminarse; mantenga copias JSON externas. El despliegue HTTPS en Vercel usa `vercel.json` para que los enlaces directos en español e inglés carguen la app. La instalación y el funcionamiento offline en dispositivos reales siguen pendientes de verificación.

After the first online load, the app can open and save data offline. When an update is available, save pending changes in all tabs first: selecting “Update” reloads the app. Browser storage can be cleared; keep external JSON backups. The HTTPS deployment on Vercel uses `vercel.json` so direct links in Spanish and English load the app. Installation and offline behavior on real devices still need verification.

Se ha comprobado en un navegador de escritorio aislado el cierre con datos ficticios y la recuperación íntegra de una copia JSON tras borrar la base de datos de prueba. Esto no sustituye las verificaciones pendientes en dispositivos reales.

Closing with fictional data and complete JSON recovery after deleting the test database have been verified in an isolated desktop browser. This does not replace the remaining checks on real devices.

El calibrador de cuentas de Histórico compara la asignación del mes abierto con el gasto medio de los últimos 3, 6 o 12 meses naturales cerrados. Usa solo meses disponibles donde la cuenta figura activa en el snapshot, incluyendo los meses sin gasto; indica cuántos se utilizaron y redondea la media al céntimo. El snapshot solo refleja el estado de la cuenta al cierre.

The account calibrator in History compares the open month's allocation against average spending over the last 3, 6 or 12 closed calendar months. Only available months where the account is active in the snapshot are counted, including months with no spending; the result includes the number used and rounds the average to the nearest cent. The snapshot only records the account's status at closing.

El radar de liquidez de Histórico proyecta el primer mes en que desaparece cada cuota y agrupa la liquidez liberada por mes. Considera la cuota del mes abierto entre las restantes, esté pagada o pendiente, y presupone cierres mensuales sucesivos e ingresos y compromisos recurrentes constantes: es una proyección, no un saldo bancario ni una garantía de pago.

The liquidity radar in History projects the first month after each installment ends and groups the monthly liquidity released. It counts the open month's installment among the remaining payments, whether paid or pending, and assumes successive monthly closings and constant income and recurring commitments: this is a projection, not a bank balance or payment guarantee.

El ritmo de gasto de Histórico compara el gasto hasta el día local actual con el disponible inicial del mes y con la media de porcentajes de los últimos 3, 6 o 12 meses naturales cerrados disponibles. En meses más cortos usa su último día; excluye los meses con disponible inicial no positivo e indica cuántos se utilizaron o excluyeron. No calcula el porcentaje actual si su base no es positiva ni si el mes abierto no coincide con el mes natural.

The spending pace in History compares spending through the current local day against the month's initial disposable income and the mean of monthly percentages over the available last 3, 6 or 12 closed calendar months. For shorter months it uses their last day; months with non-positive initial disposable income are excluded, and the result reports counts used and excluded. It does not calculate the current percentage when its base is non-positive or the open budget is not the current calendar month.

El tema claro, oscuro o del sistema se guarda localmente y se aplica antes de mostrar la aplicación. La preferencia del sistema sigue los cambios de apariencia del dispositivo.

The light, dark or system theme is stored locally and applied before the app is displayed. The system preference follows the device's appearance changes.

En Ajustes se muestra si el navegador concedió almacenamiento persistente y se puede reintentar la solicitud. Esto no sustituye las copias de seguridad: no protege del borrado manual ni de la pérdida del dispositivo.

Settings shows whether the browser granted persistent storage and allows retrying the request. This is not a substitute for backups: it does not protect against manual deletion or device loss.

Los textos que podrían interpretarse como fórmulas se preceden de un apóstrofo. Los importes se exportan con precisión de céntimos, pero Excel puede redondear números de más de 15 dígitos significativos.

Text that could be interpreted as a formula is prefixed with an apostrophe. Amounts are exported to exact cents, but Excel may round numbers exceeding 15 significant digits.
