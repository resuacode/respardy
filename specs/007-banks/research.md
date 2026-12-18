# Research: Bancos de preguntas (007)

## R1. Formato del banco: reutilizar el esquema de dominio

**Decisión**: usar tal cual `BankSchema`/`validateBank` (`src/domain/schema/bank.ts`): `{schemaVersion: 1, id, title, description?, categories: Category[]}`, con el mismo `CategorySchema` y las mismas reglas de pregunta y de valores únicos por categoría. El dominio **no cambia**.

**Justificación**: constitución IV (un único esquema versionado); ya existe, tiene tests (`validate.bank.test.ts`) y mensajes de error en español con ubicación legible. Un esquema propio duplicaría las reglas de pregunta y divergiría. La diferencia con la partida (valores libres en lugar de atados a `rows`, sin equipos ni ajustes) ya está modelada.

**Dónde vive la adaptación a filas**: en `src/features/banks/bankOps.ts` como funciones puras, no en el dominio. Es edición de un borrador (como `draftOps.ts` de la 003, que ya sigue este criterio y reutilizamos `newId`), no una regla del juego (puntuación, turnos, robo…). Así el dominio no crece y su cobertura sigue ≥ 90 %.

**Alternativas**: esquema propio (rechazado, duplicación); mover `fitToRows` al dominio (rechazado: no es una regla del juego y obligaría a tocar el contrato de la 001).

## R2. Carga de los bancos incluidos: empaquetar en el build

**Decisión**: `import.meta.glob('../../../banks/*.json', { eager: true, import: 'default' })` en `catalog.ts`; cada banco se valida en ejecución con `validateBank` (un banco inválido se descarta del catálogo y la UI lo indica; el CI ya habrá fallado antes).

**Justificación** (principio VI y offline):

- **Sin red ni rutas**: no hay `fetch`, ni 404, ni dependencia de `base: '/respardy/'`, ni de cómo GitHub Pages sirve `banks/` (que no está en `public/`: habría que moverlo o copiarlo, y el script de validación y el despliegue compartirían ruta).
- **Offline para los datos del banco**: viajan en el mismo JS que la aplicación; si la página carga, los bancos están. Con carga bajo demanda, un banco que no se hubiera pedido antes de cortar la conexión fallaría (la app no tiene service worker). **Limitación comprobada con un e2e**: los archivos de `public/media/` se piden al servidor al reproducir, así que sin acceso al sitio el audio/vídeo no cargado antes da «Error de carga» (005). Empaquetar los medios en el JS o añadir un service worker queda fuera de alcance (VI).
- **Código mínimo**: sin estados de carga/error de red en la UI ni su batería de tests.
- **Coste**: el JSON aumenta el bundle. Dos bancos pequeños son ~10–20 KiB (≈ 3–5 KiB comprimidos).
- **Umbral de revisión**: si `banks/*.json` suman más de **250 KiB**, cambiar `eager: true` por la forma perezosa de la misma API (`import.meta.glob` sin `eager`, un chunk por banco) sin tocar nada más. El script de validación puede avisar al superarlo; se deja anotado, no implementado (YAGNI).

**Alternativas**: `fetch` desde `public/banks/` con lista `index.json` (más piezas, necesita red tras cargar, estados de error); chunks perezosos desde ya (más complejidad sin beneficio con 2 bancos).

**Comprobado**: `vite.config.ts` usa `base: '/respardy/'`; los medios de archivo se resuelven con `fileUrl(src, import.meta.env.BASE_URL)` (`src/media/clip.ts`), así que los bancos escriben `media/xxx.webm` (relativo) y funciona en local, en tests y en Pages. `tsconfig.app.json` tiene `types: ["vite/client"]` (tipos de `import.meta.glob`) y `vitest` usa la misma configuración de Vite, por lo que el catálogo funciona también en tests.

## R3. Sin dependencias nuevas

- Importar: `File.text()` y `input[type=file]` (patrón de `EditorListPage`).
- Exportar: `Blob` + enlace `download` (se extrae `downloadFile(name, text)` de `downloadGame` y se comparte).
- Diálogo: componente propio `Dialog` (R6). No se adopta `<dialog>` nativo: jsdom no implementa `showModal()` de forma fiable y el proyecto ya tiene un patrón propio probado con Testing Library.

## R4. Los bancos importados no se persisten

**Decisión**: store de Zustand **sin** `persist`: `imported: Bank[]` en memoria hasta recargar; la UI lo avisa. Importar el mismo `id` sustituye al anterior importado; no choca con los incluidos (se identifican por origen + id).

**Justificación**: constitución VI limita `localStorage` a borradores y partida en curso. Los bancos se reutilizan como archivos. Lo que el usuario añade al borrador ya queda guardado con el borrador, que sí persiste.

**Alternativa**: guardar bancos importados en `localStorage` (rechazada: nueva clave, cuota, versionado de la clave, caso de borrado; sin que lo pida nadie).

## R5. Adaptación a filas (reglas)

Entrada: borrador `game`, banco, selección (por categoría, índices de pregunta).

1. Solo categorías con ≥ 1 pregunta marcada. Las preguntas elegidas se ordenan por `points` ascendente (los valores del banco solo ordenan).
2. Si una categoría tiene **más** preguntas marcadas que `game.rows.length`: **rechazo total** (no se añade nada) con un error por categoría afectada (`max` = nº de filas).
3. Pregunta `i` → `points = game.rows[i]` (la comodidad `questions[i].points === rows[i]` de la 003). Si faltan, relleno `{type:'open', points: rows[i], prompt:''}` y se cuenta como «a completar».
4. Categoría nueva: `id = newId('c')`, nombre único respecto a las categorías del borrador **y a las ya añadidas en la misma operación**, comparando con la misma normalización que `GameSchema` (recortar + `toLocaleLowerCase('es')`); si choca, sufijo ` (n)` con el menor n ≥ 2 libre. `mode` y el resto de campos de cada pregunta se clonan con `structuredClone` (no se comparte referencia con el banco).
5. **Categoría marcador**: tras añadir, las categorías preexistentes del borrador cuyas preguntas sean todas `open` con `prompt` vacío y sin `answer` ni `timeLimit` se retiran (aviso), pero nunca se deja el borrador sin categorías (siempre se añade al menos una).
6. Las nuevas categorías se anexan al final. Salida: `{ ok: true, game, report }` con `report` = `{ categories, questions, filled, renamed: [{from,to}], removedPlaceholders }`, o `{ ok: false, errors }`.

## R6. `Dialog` genérico

`ConfirmDialog` (003) atrapa el foco solo entre `button` y tiene botones fijos. Se crea `src/components/Dialog.tsx`: `role="dialog"`, `aria-modal`, `aria-labelledby`, foco inicial en el primer control (o el contenedor), Tab/Mayús+Tab cíclicos entre todos los controles enfocables, Escape cierra, al desmontar el foco vuelve a quien lo abrió. `ConfirmDialog` no se toca. El detalle del banco se muestra dentro del mismo diálogo (vista lista → vista detalle con «Volver a los bancos»), sin diálogos anidados.

## R7. Qué se ve al explorar un banco

Por pregunta: tipo en texto («Abierta», «Opciones», «Audio», «Vídeo», «Imagen», «Reto: mímica»…), valor y enunciado. **Nunca** `answer`, `options`/`correctIndex` ni `secret`. Casilla por pregunta y casilla de categoría («Seleccionar toda la categoría», con estado indeterminado si hay parte marcada).

## R8. Importación de un banco: errores

`parseBank(text)` espeja `parseImport` (límite 2 MiB; JSON inválido; `validateBank`). Añade una detección previa: si el objeto tiene `teams` o `rows` y no `categories`… más precisamente, si tiene `rows` o `teams` (claves propias de una partida) se devuelve «Este archivo es una partida, no un banco. Impórtala con «Importar JSON» en la lista de partidas.» Los demás errores salen de `validateBank` tal cual (ya en español, con ubicación).

## R9. Script de validación de CI

`scripts/validate-banks.ts` pasa a usar `validateBank` importando de `src/domain` con `tsx`. La parte pura (`bankCheck.ts`: texto + nombre de archivo → `{ ok, lines }`) se prueba con Vitest (el proyecto `ui` ya incluye `scripts/**/*.test.ts`). Además comprueba: id único entre archivos, nombre de archivo = `id` + `.json`, y que cada medio de archivo (`media.src` de audio/vídeo y `src` de imagen que no sea URL http) exista en `public/` (evita bancos que referencian medios ausentes) y que no empiece por `prueba-` (los medios de prueba no son de los bancos).

**Tipado**: `tsconfig.node.json` usa `module: nodenext`, que exige extensiones en imports relativos y rompería al importar `src/domain` (extensionless). Se cambia a `module: esnext` + `moduleResolution: bundler` (como `tsconfig.app.json`); es compatible con `vite.config.ts`, `playwright.config.ts`, `e2e` y `scripts`. Se verifica con `npm run typecheck`.

## R10. Medios propios sin derechos de autor

**Disponible en la máquina** (comprobado): no hay `ffmpeg` del sistema, pero Playwright trae uno mínimo en `~/.cache/ms-playwright/ffmpeg-1013/ffmpeg-linux` con `libvpx-vp9`, `image2pipe` y muxer `webm`; y Python 3 con `wave`/`zlib`. Con eso se pueden generar **sin material de terceros**:

- **Audio**: WAV mono 8-bit/11 025 Hz sintetizado con `wave` (melodías sencillas compuestas por tonos puros, no fragmentos de canciones existentes): unos 5–8 s, < 100 KiB.
- **Vídeo**: WebM VP9 de 3–4 s, 320×180, sin audio, de animación geométrica generada fotograma a fotograma como PNG (escritos a mano con `zlib`) y enviados a ffmpeg por `image2pipe`. Objetivo < 60 KiB.
- **Imágenes**: SVG escritos a mano (formas, banderas simplificadas no; solo formas y colores propios).

El generador (`scripts/generate-bank-media.mjs`) se versiona para que sea reproducible y se declara en `public/media/LICENCIA.md`: «Obra del proyecto Respardy, dedicada al dominio público (CC0 1.0)». Las melodías son composiciones triviales propias (escala/arpegio), no obras protegidas. **No se usa YouTube** en los bancos incluidos: no se puede verificar la licencia de un vídeo desde aquí y pondría en riesgo el funcionamiento sin conexión. Los `prueba-*` no se usan en los bancos.

**Limitación a comunicar**: un audio sintético de tonos permite preguntas como «¿Qué instrumento/nota/cuántas notas suenan?» o «¿qué melodía popular?» solo si la melodía fuese de dominio público, así que el banco usa preguntas de oído (contar notas, ¿sube o baja?, ¿rápido o lento?), válidas y jugables; no «adivina la canción».

## R11. Integración con el editor

`EditorPage` ya renderiza botones de acción en la cabecera (Jugar, Exportar). Se añaden «Añadir desde un banco» y «Guardar como banco». Tras añadir se llama `onChange(nextGame)` (→ `draftStore.update`, que ya persiste). El estado de apertura de los diálogos es local a la página. Los avisos usan `role="status"` (resultado) y `role="alert"` (errores), como `EditorListPage`.

## R12. Pruebas

- **Rojo primero** (Vitest): `bankOps` (filas, exceso, relleno, nombres, ids, marcador, inmutabilidad del banco), `bankImport`, `bankCheck`, `catalog`, `bankStore`, `Dialog`, componentes de banco, integración en `EditorPage`.
- **E2E** (Playwright, `e2e/banks.spec.ts`), escrito antes de cerrar la UI: nueva partida → «Añadir desde un banco» → banco → categoría → añadir → Jugar → casilla; importar un banco propio; offline tras cargar. Se avisa si algún e2e no se vio en rojo (p. ej. si el test se escribe tras la UI de un paso intermedio).
