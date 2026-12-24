# Mis Cuentas Claras · My Accounts in Order

[![CI](https://github.com/Marius9595/your-accounts-in-order/actions/workflows/ci.yml/badge.svg)](https://github.com/Marius9595/your-accounts-in-order/actions/workflows/ci.yml)
[![Version](https://img.shields.io/github/package-json/v/Marius9595/your-accounts-in-order)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Aplicación web instalable (PWA), de código abierto y centrada en la privacidad, para presupuestos mensuales de base cero con cuentas virtuales, en español e inglés.

An open source, privacy-first installable web app (PWA) for monthly zero-based budgeting with virtual accounts, in Spanish and English.

**[Abrir la aplicación](https://your-accounts-in-order.vercel.app/es/cuentas) · [Open the app](https://your-accounts-in-order.vercel.app/en/accounts)**

## Por qué / Why

Cada euro de ingresos recibe un propósito antes de gastarse: se reparte entre cuentas virtuales (comida, ocio, ahorro…) y cada gasto se apunta contra una de ellas. Al cerrar el mes, el resultado queda congelado y el histórico ayuda a ajustar el siguiente. Todo ocurre en tu dispositivo: sin cuentas de usuario, sin servidor y sin conexión con tu banco.

Every unit of income gets a purpose before it is spent: it is split into virtual accounts (groceries, leisure, savings…) and each expense is recorded against one of them. Closing the month freezes the result, and the history helps tune the next one. Everything happens on your device: no user accounts, no server and no connection to your bank.

## Funcionalidades / Features

- **Presupuesto de base cero / Zero-based budgeting:** cuentas virtuales, ingresos, compromisos fijos y gastos, con cierre mensual atómico. / virtual accounts, income, fixed commitments and expenses, with atomic monthly closing.
- **Conciliación manual / Manual reconciliation:** saldo bancario esperado con colchón fijo configurable. / expected bank balance with a configurable fixed buffer.
- **Histórico / History:** evolución del ahorro, calibrador de cuentas, radar de liquidez y ritmo de gasto. / savings evolution, account calibrator, liquidity radar and spending pace.
- **Tus datos, tu control / Your data, your control:** copias JSON restaurables, exportación CSV e [importación desde hojas de cálculo](docs/importing-data.md). / restorable JSON backups, CSV export and [spreadsheet import](docs/importing-data.md).
- **Instalable y sin conexión / Installable and offline:** PWA con modo demo, tema claro/oscuro y navegación móvil. / PWA with demo mode, light/dark theme and mobile navigation.

El detalle de cada funcionalidad y sus límites está en el [changelog](CHANGELOG.md).

Each feature's details and limitations are described in the [changelog](CHANGELOG.md).

## Primeros pasos / Getting started

La primera vez, si todavía no tienes datos personales en ese navegador, la app abre una demo con un recorrido guiado. Al final puedes crear tu presupuesto desde cero o importar un archivo JSON en el formato de copia v1. Puedes instalar la app desde el menú del navegador y usarla sin conexión tras la primera carga online.

On your first visit, if you have no personal data in that browser, the app opens a demo with a guided tour. At the end you can start a budget from scratch or import a JSON file in the v1 backup format. You can install the app from the browser menu and use it offline after the first online load.

## Privacidad y copias / Privacy and backups

Los datos financieros se guardan en IndexedDB en el navegador. La app no tiene servidor de datos ni se conecta a tu banco. Guarda copias JSON en un lugar seguro fuera del dispositivo: no están cifradas y el navegador puede borrar el almacenamiento local aunque haya concedido almacenamiento persistente. Solo JSON permite restaurar los datos; CSV es para consulta.

¿Vienes de una hoja de cálculo? Consulta [cómo importar tus datos](docs/importing-data.md#español) con el esquema JSON y un prompt para que una IA haga la conversión.

Financial data is stored in the browser's IndexedDB. The app has no data server and does not connect to your bank. Keep JSON backups in a safe place outside the device: they are unencrypted, and the browser can clear local storage even when persistent storage is granted. Only JSON can restore data; CSV is for viewing.

Coming from a spreadsheet? See [how to import your data](docs/importing-data.md#english), with the JSON schema and a prompt for an AI assistant to do the conversion.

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

## Arquitectura / Architecture

React 19, TypeScript, Vite, Dexie (IndexedDB), i18next y Recharts. El negocio se organiza en módulos con dominio puro, aplicación e infraestructura: `budgeting`, `expenses`, `analytics` (solo lectura) y el kernel `shared`. ESLint hace cumplir los límites entre capas; consulta las [guías de ingeniería](docs/engineering-guidelines.md).

React 19, TypeScript, Vite, Dexie (IndexedDB), i18next and Recharts. Business logic is organized into modules with a pure domain, application and infrastructure layers: `budgeting`, `expenses`, `analytics` (read-only) and the `shared` kernel. ESLint enforces layer boundaries; see the [engineering guidelines](docs/engineering-guidelines.md).

## Desarrollo / Development

Con Node.js 24, ejecuta `npm ci` y `npm run dev` para iniciar la app en local. GitHub Actions ejecuta `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integration` y `npm run build` en cada push y pull request.

With Node.js 24, run `npm ci` and `npm run dev` to start the app locally. GitHub Actions runs `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integration`, and `npm run build` on every push and pull request.

## Versiones / Releases

El proyecto sigue [versionado semántico](https://semver.org/lang/es/). La versión de `package.json` se muestra en Ajustes y cada cambio se registra en el [changelog](CHANGELOG.md). El proceso de publicación está en la [guía de contribución](CONTRIBUTING.md#publicar-una-versión).

The project follows [Semantic Versioning](https://semver.org/). The `package.json` version is shown in Settings, and every change is recorded in the [changelog](CHANGELOG.md). The release process is described in the [contributing guide](CONTRIBUTING.md#releasing-a-version).

## Contribuciones y licencia / Contributing and license

Consulta la [guía de contribución](CONTRIBUTING.md) para comunicar errores y enviar cambios. El código se publica bajo la [licencia MIT](LICENSE).

See the [contributing guide](CONTRIBUTING.md) for reporting bugs and submitting changes. The code is released under the [MIT license](LICENSE).
