# Importar datos desde otra herramienta / Importing data from another tool

[Español](#español) · [English](#english)

## Español

Si llevas tus cuentas en una hoja de cálculo (Excel, Google Sheets…) puedes traer tu historial a la app. No hay un importador de Excel: la app restaura copias JSON, así que el proceso consiste en convertir tu hoja a ese formato, por ejemplo con ayuda de una IA, y restaurarlo.

- Esquema: [`import/schema.json`](import/schema.json) (JSON Schema draft-07)
- Ejemplo válido con un mes cerrado y uno abierto: [`import/example.json`](import/example.json)

También puedes descargar ambos archivos desde **Ajustes → Restaurar copia**. La opción **Importar mis datos** al final del recorrido te lleva allí después de salir de la demo.

> [!WARNING]
> Restaurar **sustituye todos los datos** de la app. Si ya tienes datos, descarga antes una copia desde **Ajustes → Descargar copia JSON**.

### Pasos

1. Adjunta a una IA tu hoja de cálculo, el esquema y el ejemplo, junto con el prompt de abajo.
2. Revisa la tabla de comprobación que devuelve: los totales de cada mes deben coincidir con tu hoja.
3. Guarda el resultado como archivo `.json`.
4. En la app, ve a **Ajustes → Restaurar copia** y elige el archivo.
5. Si se rechaza, la app muestra un aviso genérico y no modifica tus datos. El motivo concreto (por ejemplo, `Incorrect closed surplus`) aparece en la consola del navegador (F12 → Consola). Pásaselo a la IA para que lo corrija.

### Reglas que el esquema no puede expresar

La restauración las comprueba y rechaza el archivo si no se cumplen:

1. Los importes son **céntimos enteros**: 12,34 € = `1234`.
2. Hay un presupuesto por mes (`periodKey` = `YYYY-MM`). Exactamente uno es `OPEN` y debe ser el **mes más reciente**; los anteriores son `CLOSED`. Si el último mes de tu hoja no es el actual, ciérralo en la app hasta llegar al mes en curso.
3. El catálogo `data.accounts` tiene exactamente una cuenta `RESIDUAL` (la que recibe lo no asignado, activa) y exactamente una con `role: "SAVINGS"`. Cada mes también contiene una de cada.
4. Cada cuenta de un mes existe en el catálogo con el mismo `id`, tipo y rol. Las cuentas del mes `OPEN` son idénticas a las del catálogo y toda cuenta activa del catálogo está en él.
5. En cada mes `CLOSED`, `surplusCents` = ingresos − fijos − gastos de ese mes (puede ser negativo).
6. Cada gasto apunta a un mes existente y a una cuenta de ese mes, y su fecha cae dentro de ese mes en UTC. Usa las 12:00 UTC (`2026-11-10T12:00:00.000Z`) para que la zona horaria no lo cambie de día.
7. Los ids son únicos: meses por `periodKey`, cuentas, gastos, ajustes por `key`, e ingresos y fijos dentro de cada mes.

Las cuentas de la app son **cuentas presupuestarias virtuales** (sobres), no cuentas bancarias. Tus categorías de gasto encajan como cuentas.

### Prompt sugerido

```text
Extrae los datos de esta hoja de cálculo y genera UN único JSON que cumpla
estrictamente el JSON Schema adjunto, usando el ejemplo adjunto como referencia.
Reglas:
- Importes en céntimos enteros.
- Un presupuesto por mes con periodKey YYYY-MM. Solo el mes más reciente va OPEN
  (surplusCents 0, closedAtIso null); los anteriores CLOSED, con closedAtIso el
  último día del mes a las 23:00:00.000Z y surplusCents = ingresos − fijos − gastos.
- Crea un catálogo de cuentas presupuestarias a partir de las categorías de gasto,
  con ids estables (acc-<nombre>), exactamente una cuenta RESIDUAL
  ("Varios o imprevistos") y una con role "SAVINGS". Las cuentas del mes OPEN
  coinciden exactamente con el catálogo.
- Cada gasto lleva su accountId y una fecha a las 12:00:00.000Z dentro de su mes.
- Los fijos de meses cerrados van PAID; los préstamos a plazos, INSTALLMENT con
  las cuotas restantes.
No inventes datos; si algo es ambiguo, pregúntame. Devuelve solo el JSON y,
aparte, una tabla de comprobación con los totales por mes.
```

## English

If you track your finances in a spreadsheet (Excel, Google Sheets…), you can bring your history into the app. There is no spreadsheet importer: the app restores JSON backups, so you convert your sheet to that format, for example with an AI assistant, and restore it.

- Schema: [`import/schema.json`](import/schema.json) (JSON Schema draft-07; descriptions are in Spanish)
- Valid example with one closed and one open month: [`import/example.json`](import/example.json)

You can also download both files from **Settings → Restore backup**. Choose **Import my data** at the end of the tour to go there after leaving the demo.

> [!WARNING]
> Restoring **replaces all data** in the app. If you already have data, download a backup first from **Settings → Download JSON backup**.

### Steps

1. Give an AI assistant your spreadsheet, the schema, the example and the prompt below.
2. Check the verification table it returns: each month's totals must match your sheet.
3. Save the result as a `.json` file.
4. In the app, open **Settings → Restore backup** and pick the file.
5. If it is rejected, the app shows a generic notice and leaves your data unchanged. The specific reason (for example `Incorrect closed surplus`) is logged to the browser console (F12 → Console). Give it to the AI to fix.

### Rules the schema cannot express

Restoring checks them and rejects the file otherwise:

1. Amounts are **integer cents**: €12.34 = `1234`.
2. One budget per month (`periodKey` = `YYYY-MM`). Exactly one is `OPEN` and it must be the **latest month**; earlier ones are `CLOSED`. If your sheet's latest month is not the current one, close months in the app until you reach it.
3. The `data.accounts` catalog has exactly one active `RESIDUAL` account (it receives whatever is unassigned) and exactly one with `role: "SAVINGS"`. Every month contains one of each too.
4. Every account in a month exists in the catalog with the same `id`, kind and role. The `OPEN` month's accounts equal the catalog, and every active catalog account is in it.
5. For each `CLOSED` month, `surplusCents` = income − fixed payments − expenses of that month (may be negative).
6. Each expense points to an existing month and an account of that month, and its date falls within that month in UTC. Use 12:00 UTC (`2026-11-10T12:00:00.000Z`) so time zones do not move it to another day.
7. Ids are unique: months by `periodKey`, accounts, expenses, settings by `key`, and income and fixed payments within each month.

Accounts in the app are **virtual budget accounts** (envelopes), not bank accounts. Your spending categories map to accounts.

### Suggested prompt

```text
Extract the data from this spreadsheet and produce ONE JSON document that strictly
follows the attached JSON Schema, using the attached example as a reference.
Rules:
- Amounts in integer cents.
- One budget per month with periodKey YYYY-MM. Only the latest month is OPEN
  (surplusCents 0, closedAtIso null); earlier months are CLOSED, with closedAtIso
  the last day of the month at 23:00:00.000Z and
  surplusCents = income − fixed payments − expenses.
- Build a catalog of budget accounts from the spending categories, with stable ids
  (acc-<name>), exactly one RESIDUAL account ("Other / unexpected") and one with
  role "SAVINGS". The OPEN month's accounts match the catalog exactly.
- Every expense has its accountId and a date at 12:00:00.000Z within its month.
- Fixed payments in closed months are PAID; instalment loans are INSTALLMENT with
  the remaining payments.
Do not invent data; ask me if anything is ambiguous. Return only the JSON and,
separately, a verification table with each month's totals.
```
