# Contribuir / Contributing

## Español

- **Errores y propuestas:** abre una incidencia con los pasos, el resultado esperado y el navegador o dispositivo si es relevante. Usa la demo o datos ficticios; no adjuntes copias JSON, CSV ni capturas con datos personales. Si el problema es de seguridad, consulta [SECURITY.md](SECURITY.md) antes de publicar detalles.
- **Cambios de código:** usa Node.js 24 y sigue los pasos de desarrollo del [README](README.md) y las [guías de ingeniería](docs/engineering-guidelines.md). Antes de enviar el PR, ejecuta las mismas comprobaciones que la CI. Si cambia un comportamiento, añade una prueba que lo cubra.
- **Changelog:** si el cambio es visible para quien usa la app, añade una entrada bilingüe en la sección `[Unreleased]` del [CHANGELOG](CHANGELOG.md) bajo `Añadido / Added`, `Cambiado / Changed`, `Corregido / Fixed`, `Eliminado / Removed` o `Seguridad / Security`.

### Publicar una versión

1. Elige la versión según [versionado semántico](https://semver.org/lang/es/): *patch* para correcciones, *minor* para funcionalidades compatibles y *major* para cambios incompatibles, como un nuevo formato de copia JSON que no restaure las anteriores.
2. En el [CHANGELOG](CHANGELOG.md), renombra `[Unreleased]` a `[X.Y.Z] - AAAA-MM-DD`, añade una sección `[Unreleased]` vacía y actualiza los enlaces de comparación del final.
3. Ejecuta `npm version X.Y.Z --no-git-tag-version`, haz commit de `package.json`, `package-lock.json` y `CHANGELOG.md` con el mensaje `release: vX.Y.Z` y crea la etiqueta con `git tag vX.Y.Z`.
4. Publica con `git push --follow-tags` y crea la *release* en GitHub copiando las notas del changelog.

## English

- **Bugs and suggestions:** open an issue with steps, the expected result, and the browser or device when relevant. Use the demo or fictional data; do not attach JSON backups, CSV exports, or screenshots with personal data. For security issues, see [SECURITY.md](SECURITY.md) before posting details.
- **Code changes:** use Node.js 24 and follow the development steps in the [README](README.md) and the [engineering guidelines](docs/engineering-guidelines.md). Before opening a PR, run the same checks as CI. If behavior changes, add a test covering it.
- **Changelog:** if the change is visible to app users, add a bilingual entry to the `[Unreleased]` section of the [CHANGELOG](CHANGELOG.md) under `Añadido / Added`, `Cambiado / Changed`, `Corregido / Fixed`, `Eliminado / Removed` or `Seguridad / Security`.

### Releasing a version

1. Pick the version following [Semantic Versioning](https://semver.org/): *patch* for fixes, *minor* for backward-compatible features and *major* for breaking changes, such as a new JSON backup format that cannot restore older ones.
2. In the [CHANGELOG](CHANGELOG.md), rename `[Unreleased]` to `[X.Y.Z] - YYYY-MM-DD`, add an empty `[Unreleased]` section and update the comparison links at the bottom.
3. Run `npm version X.Y.Z --no-git-tag-version`, commit `package.json`, `package-lock.json` and `CHANGELOG.md` with the message `release: vX.Y.Z`, and create the tag with `git tag vX.Y.Z`.
4. Publish with `git push --follow-tags` and create the GitHub release by copying the changelog notes.
