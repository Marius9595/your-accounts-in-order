# Your Accounts in Order

Aplicación web instalable (PWA) para presupuestos mensuales de base cero con cuentas virtuales, en español e inglés.

An installable web app (PWA) for monthly zero-based budgeting with virtual accounts, in Spanish and English.

**[Abrir la aplicación](https://your-accounts-in-order.vercel.app/es/cuentas) · [Open the app](https://your-accounts-in-order.vercel.app/en/accounts)**

## Primeros pasos / Getting started

La primera vez, si todavía no tienes datos personales en ese navegador, la app abre una demo con un recorrido guiado. Al final puedes crear tu presupuesto desde cero o importar un archivo JSON en el formato de copia v1. Puedes instalar la app desde el menú del navegador y usarla sin conexión tras la primera carga online.

On your first visit, if you have no personal data in that browser, the app opens a demo with a guided tour. At the end you can start a budget from scratch or import a JSON file in the v1 backup format. You can install the app from the browser menu and use it offline after the first online load.

## Privacidad y copias / Privacy and backups

Los datos financieros se guardan en IndexedDB en el navegador. La app no tiene servidor de datos ni se conecta a tu banco. Guarda copias JSON en un lugar seguro fuera del dispositivo: no están cifradas y el navegador puede borrar el almacenamiento local aunque haya concedido almacenamiento persistente. Solo JSON permite restaurar los datos; CSV es para consulta.

¿Vienes de una hoja de cálculo? Consulta [cómo importar tus datos](docs/importing-data.md#español) con el esquema JSON y un prompt para que una IA haga la conversión.

Financial data is stored in the browser's IndexedDB. The app has no data server and does not connect to your bank. Keep JSON backups in a safe place outside the device: they are unencrypted, and the browser can clear local storage even when persistent storage is granted. Only JSON can restore data; CSV is for viewing.

Coming from a spreadsheet? See [how to import your data](docs/importing-data.md#english), with the JSON schema and a prompt for an AI assistant to do the conversion.

## Desarrollo / Development

Con Node.js 24, ejecuta `npm ci` y `npm run dev` para iniciar la app en local. GitHub Actions ejecuta `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integration` y `npm run build` en cada push y pull request.

With Node.js 24, run `npm ci` and `npm run dev` to start the app locally. GitHub Actions runs `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integration`, and `npm run build` on every push and pull request.

## Modo demo / Demo mode

Puedes saltar el recorrido o seguir explorando. Si sales sin crear un presupuesto,
puedes volver a probar la demo desde Cuentas. Los datos ficticios se guardan en
una base IndexedDB separada que permanece al recargar la
misma pestaña. «Salir de la demo» pide confirmación y elimina esa base sin tocar
los datos personales. Si se cierra la pestaña sin salir, el navegador puede
conservar la base de ejemplo; las pestañas duplicadas pueden compartirla, por lo
que salir en una afecta a las demás.

You can skip the tour or keep exploring. If you leave without creating a budget,
you can try the demo again from Accounts. Fictional data uses a separate
IndexedDB database that survives a reload in
the same tab. “Exit demo” asks for confirmation and deletes that database without
touching personal data. Closing the tab without exiting may leave the example
database in browser storage; duplicated tabs can share it, so exiting in one
affects the others.

## Estado actual / Current status

La interfaz Papel Editorial usa superficies cálidas, títulos con serifa y cifras monoespaciadas con fuentes del dispositivo, sin descargas de fuentes. La navegación móvil tiene cuatro pestañas con la acción «Apuntar» gasto en el centro, y Ajustes está en la cabecera.

The Editorial Paper interface uses warm surfaces, serif headings, and monospaced figures with system fonts, without font downloads. Mobile navigation has four tabs with the “Add” expense action in the middle, and Settings in the header.

El panel permite gestionar presupuestos, cuentas, ingresos, compromisos y gastos. El cierre es atómico. Desde Ajustes se pueden exportar y restaurar copias JSON de los datos financieros. El idioma y tema del navegador no forman parte de la copia. También se pueden descargar CSV independientes para gastos y resúmenes mensuales: usan UTF-8, separador y decimal según el idioma, y los nombres históricos de las cuentas.

The app manages budgets, accounts, income, commitments and expenses. Closing is atomic. Settings can export and restore JSON backups of financial data. Browser language and theme are not part of the backup. Separate expense and monthly summary CSV files use UTF-8, language-specific separators and decimals, and historical account names.

El saldo bancario esperado se compara manualmente con el del banco. En Ajustes se puede configurar el colchón fijo bancario, incluido en el saldo esperado y en las copias JSON, sin alterar el presupuesto disponible.

Compare the expected bank balance with your bank's balance manually. Settings supports a fixed bank buffer, included in the expected bank balance and JSON backups without changing the available budget.

En Cuentas se pueden consultar los meses cerrados en modo de solo lectura. El saldo bancario histórico no se muestra porque el colchón bancario no se guarda por mes.

Accounts can display closed months read-only. Historical bank balances are not shown because the bank buffer is not stored per month.

Las barras de Cuentas muestran el gasto frente a la asignación. Con asignación cero o negativa se muestran los importes sin calcular un porcentaje.

Account progress bars show spending against the allocation. For zero or negative allocations, amounts are shown without calculating a percentage.

Cada presupuesto abierto tiene una cuenta protegida de ahorro intencional: empieza en 0 €, admite gastos y mantiene su asignación al abrir el mes siguiente. La asignación expresa una intención, no ahorro real.

Each open budget has a protected intentional savings account: it starts at €0, accepts expenses, and carries its allocation into the next month. Its allocation expresses an intention, not actual savings.

Histórico muestra la evolución del ahorro con un gráfico y una tabla accesible. Usa exclusivamente el excedente cerrado; no suma la asignación de ahorro. La tasa divide ese excedente entre los ingresos del mes, conserva los déficits y no se calcula cuando los ingresos son cero.

History shows savings evolution in a chart and an accessible table. It uses only the closed surplus; it does not add the savings allocation. The rate divides that surplus by the month's income, retains deficits, and is unavailable when income is zero.

Se han comprobado la instalación y el guardado sin conexión en dispositivos móviles reales. Cuando haya una actualización, guarda primero los cambios pendientes en todas las pestañas: al pulsar «Actualizar» la aplicación se recarga. El despliegue HTTPS en Vercel usa `vercel.json` para que los enlaces directos en español e inglés carguen la app.

Installation and offline saving have been checked on real mobile devices. When an update is available, save pending changes in all tabs first: selecting “Update” reloads the app. The HTTPS deployment on Vercel uses `vercel.json` so direct links in Spanish and English load the app.

Se ha comprobado en un navegador de escritorio aislado el cierre con datos ficticios y la recuperación íntegra de una copia JSON tras borrar la base de datos de prueba.

Closing with fictional data and complete JSON recovery after deleting the test database have been verified in an isolated desktop browser.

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

## Contribuciones y licencia / Contributing and license

Consulta la [guía de contribución](CONTRIBUTING.md) para comunicar errores y enviar cambios. El código se publica bajo la [licencia MIT](LICENSE).

See the [contributing guide](CONTRIBUTING.md) for reporting bugs and submitting changes. The code is released under the [MIT license](LICENSE).
