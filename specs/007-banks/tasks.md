# Tasks: Bancos de preguntas

**Input**: documentos de diseño de `specs/007-banks/` (spec, plan, research, data-model, contracts, quickstart)

**Orden TDD (constitución II)**: dentro de cada fase, las tareas de test van antes y se ejecutan en **rojo** (`npm test` o `npm run e2e`, comprobar que falla por la razón esperada, anotarlo en el informe de T052) antes de las de implementación. **Ninguna tarea toca `src/domain/`.**

## Formato: `[ID] [P?] [Story] Descripción con ruta`

- **[P]**: paralelizable (archivos distintos, sin dependencias abiertas).
- Los textos y nombres accesibles son los de [contracts/ui.md](./contracts/ui.md); las firmas, las de [contracts/banks-api.md](./contracts/banks-api.md).

## Phase 1: Setup

- [x] T001 Cambiar `tsconfig.node.json` a `module: esnext` + `moduleResolution: bundler` (R9) y comprobar que `npm run typecheck` sigue en verde (antes de que `scripts/` importe `src/domain`).
- [x] T002 [P] Test en rojo de `downloadFile` en `src/features/editor/exportImport.test.ts` (crea un enlace `download` con el nombre dado y revoca la URL; `downloadGame` sigue usando el nombre de `fileNameFor`); `npm test`, comprobar que falla.
- [x] T003 [P] Tests en rojo de `Dialog` en `src/components/Dialog.test.tsx`: rol `dialog` con nombre accesible, foco inicial dentro, Tab y Mayús+Tab cíclicos entre botones, casillas y campos, Escape llama a `onClose`, el foco vuelve al botón que lo abrió al desmontar (R6); `npm test`, comprobar que falla.
- [x] T004 Extraer `downloadFile(name, text)` en `src/features/editor/exportImport.ts` y hacer que `downloadGame` lo use (verde T002 y los tests existentes de exportImport).
- [x] T005 [P] Implementar `src/components/Dialog.tsx` (y sus estilos en `src/features/editor/editor.css`, reutilizando `dialog-backdrop`/`dialog`) hasta poner T003 en verde.

---

## Phase 2: Fundacional (lógica pura, catálogo, validación)

**Bloquea** a todas las historias.

### Tests en rojo

- [x] T006 [P] Tests de `addFromBank` en `src/features/banks/bankOps.test.ts` con tipos de [data-model.md](./data-model.md) (`Selection.questionIndexes`, `AddReport.*`): orden por valor, asignación `questions[i].points === game.rows[i]`, relleno con abiertas vacías (`AddReport.filled`), rechazo total por exceso (`errors` por categoría con `max`/`selected`), ids nuevos, nombres únicos con sufijo «(2)», «(3)» también entre las añadidas en la misma operación, retirada de categoría marcador vacía y no de la editada (`removedPlaceholders`), modo y campos de cada tipo de pregunta conservados (audio con pasos, reto, opciones), no muta `game` ni `bank`, resultado sin errores de `validateGame` salvo los vacíos de relleno.
- [x] T007 [P] Tests de `exportBank` y `describeReport`/`countQuestions` en `src/features/banks/bankOps.export.test.ts`: banco sin equipos ni ajustes, `schemaVersion: 1`, errores en español con título vacío, sin categorías marcadas o categorías inválidas; ida y vuelta exportar → `validateBank` → `addFromBank` conserva preguntas y valores; textos de aviso en singular y plural.
- [x] T008 [P] Tests de `parseBank` en `src/features/banks/bankImport.test.ts`: banco válido, no JSON, > 2 MiB, versión no soportada, errores múltiples con ubicación, y «es una partida» (objeto con `rows`/`teams`) con el texto exacto del contrato.
- [x] T009 [P] Tests de `loadIncludedBanks` en `src/features/banks/catalog.test.ts`: acepta mapa de archivos, descarta y reporta los inválidos, ids duplicados; y test «hay ≥ 2 bancos incluidos con las seis tipos de pregunta y los tres tipos de reto» sobre `includedBanks` (rojo hasta T026).
- [x] T010 [P] Tests de `useBankStore` en `src/features/banks/bankStore.test.ts`: `importText` válido añade a `imported`, el mismo `id` sustituye, error conserva la lista y rellena `importErrors`, `dismiss`, y **no escribe en `localStorage`** (espiar `Storage.prototype.setItem`).
- [x] T011 [P] Tests de `checkBank` en `scripts/bankCheck.test.ts`: banco válido → `ok`; JSON roto; error de esquema con archivo y ubicación en español; nombre de archivo distinto del `id`; id repetido (`seenIds`); medio de archivo inexistente (`exists`); medio `prueba-*`; YouTube no permitido en bancos incluidos.

Ejecutar `npm test` y comprobar que T006–T011 fallan (módulos inexistentes).

### Implementación

- [x] T012 Implementar `src/features/banks/bankOps.ts` (`addFromBank`, `exportBank`, `describeReport`, `countQuestions`; reutiliza `newId` de `src/features/editor/draftOps.ts`) hasta verde T006 y T007.
- [x] T013 [P] Implementar `src/features/banks/bankImport.ts` (`parseBank`, `MAX_BANK_CHARS`) hasta verde T008.
- [x] T014 [P] Implementar `src/features/banks/catalog.ts` (`loadIncludedBanks` y `includedBanks` con `import.meta.glob('../../../banks/*.json', { eager: true, import: 'default' })`); verde de T009 salvo el test de contenido (rojo hasta T026).
- [x] T015 [P] Implementar `src/features/banks/bankStore.ts` (Zustand sin `persist`) hasta verde T010.
- [x] T016 [P] Implementar `scripts/bankCheck.ts` (puro, R9) hasta verde T011.
- [x] T017 Reescribir `scripts/validate-banks.ts`: leer `banks/*.json`, llamar a `checkBank` con `exists` sobre `public/`, imprimir ✔/✘ por archivo y los errores en español, `process.exit(1)` si hay alguno (y 0 sin bancos); ejecutar `npm run validate:banks` y `npm run typecheck`.

**Checkpoint**: la lógica pura y el script están verdes; el test de contenido de T009 sigue en rojo a propósito.

---

## Phase 3: US2 — Bancos incluidos con reto, audio y vídeo (P1)

**Meta**: dos bancos válidos con medios propios, validados en CI y jugables sin conexión.
**Test independiente**: `npm run validate:banks` pasa con los bancos y falla con uno roto (quickstart).

- [x] T018 [US2] Test en rojo en `scripts/bankCheck.test.ts`/`src/features/banks/catalog.test.ts` (ya escritos T009, T011): ejecutar `npm test` y `npm run validate:banks` y anotar que el contenido de bancos falla (0 bancos, `includedBanks.length < 2`).
- [x] T019 [P] [US2] Escribir `scripts/generate-bank-media.mjs` (R10): WAV de tonos (sin material de terceros), WebM VP9 320×180 de 3–4 s por `~/.cache/ms-playwright/ffmpeg-*/ffmpeg-linux` con `image2pipe`, y SVG propios; parámetros de salida a `public/media/`.
- [x] T020 [US2] Ejecutar el generador y confirmar tamaños (< 100 KiB audio, < 60 KiB vídeo cada uno), que los archivos se reproducen (`ffprobe`/cabeceras) y guardar `public/media/banco-*.wav|webm|svg`.
- [x] T021 [P] [US2] Escribir `public/media/LICENCIA.md` (autoría Respardy, CC0 1.0, lista de medios y del script generador).
- [x] T022 [US2] Crear `banks/cultura-general.json` (≥ 2 categorías, preguntas abiertas, de opciones e imagen con SVG propios; descripción con autoría).
- [x] T023 [US2] Crear `banks/fiesta-multimedia.json` (categorías de audio con `revealSteps`, de vídeo y de reto con imitación, dibujo y mímica; medios `media/banco-*`; descripción con licencia CC0; sin YouTube).
- [x] T024 [US2] Ejecutar `npm test` y `npm run validate:banks`: verde (incluido el test de contenido de T009); añadir en `scripts/validate-banks.ts` un aviso si los bancos suman > 250 KiB (R2).
- [x] T025 [US2] Confirmar que `.github/workflows/ci.yml` ya ejecuta `npm run validate:banks` (sí) y que la validación negativa del quickstart falla con ubicación en español.

**Checkpoint**: US2 completa; el CI valida los bancos.

---

## Phase 4: US1 — Montar una partida desde un banco (P1) 🎯 MVP

**Test independiente**: borrador nuevo → «Añadir desde un banco» → banco → categoría → «Añadir al borrador» → «Jugar» (e2e).

### Tests en rojo (componentes, integración y e2e, todos antes de la UI)

- [x] T026 [P] [US1] Tests de `BankDetail` en `src/features/banks/BankDetail.test.tsx` (Testing Library por rol/nombre): `fieldset` por categoría con leyenda, casilla «Seleccionar toda la categoría» (marca todo y queda indeterminada con selección parcial), casilla por pregunta con nombre `{valor} · {tipo}: {enunciado}`, **ninguna respuesta, opción correcta ni secreto en el DOM**, «Añadir al borrador» deshabilitado sin selección.
- [x] T027 [P] [US1] Tests de `BankPicker` (lista) en `src/features/banks/BankPicker.test.tsx`: lista «Bancos disponibles» con título, descripción, recuentos y etiqueta «Importado»; abrir detalle y «Volver a los bancos»; añadir con éxito llama a `onAdd` y cierra; exceso → `role="alert"` con el texto del contrato y el borrador intacto; Escape cierra sin cambios.
- [x] T028 [P] [US1] Tests de integración en `src/features/editor/EditorPage.banks.test.tsx`: botón «Añadir desde un banco» abre el diálogo, añadir una categoría entera actualiza el borrador (categoría presente, marcador vacío retirado, «Jugar» habilitado), aviso en `role="status"`, el foco vuelve al botón, el borrador persiste en `respardy:drafts:v1`.
- [x] T029 [US1] Escribir `e2e/banks.spec.ts` (flujo principal): `#/editor` → «Nueva partida» → «Añadir desde un banco» → «Cultura general» → «Seleccionar toda la categoría» → «Añadir al borrador» → «Jugar» → abrir una casilla y puntuar; segunda parte: preguntas sueltas de audio, vídeo y reto de «Fiesta multimedia». Ejecutar `npm run e2e -- banks` y **comprobar que falla** (aún no hay botón).
- [x] T030 [US1] Ejecutar `npm test` y comprobar que T026–T028 fallan antes de implementar.

### Implementación

- [x] T031 [P] [US1] Implementar `src/features/banks/BankDetail.tsx` (verde T026).
- [x] T032 [US1] Implementar `src/features/banks/BankPicker.tsx` con `Dialog`, `includedBanks` y `useBankStore`, usando `addFromBank` y `describeReport` (verde T027).
- [x] T033 [US1] Integrar en `src/features/editor/EditorPage.tsx` el botón «Añadir desde un banco», el diálogo y el aviso `role="status"` tras `onChange(result.game)` (verde T028).
- [x] T034 [US1] Ejecutar `npm run e2e -- banks` hasta verde y `npm test`.

**Checkpoint**: MVP (US1 + US2).

---

## Phase 5: US3 — Importar un banco propio (P2)

**Test independiente**: importar un banco válido y uno con tres errores (e2e y componente).

- [x] T035 [P] [US3] Tests en rojo en `src/features/banks/BankPicker.import.test.tsx`: «Importar banco…» con archivo válido aparece con «Importado» y el aviso; archivo inválido muestra todos los errores en `role="alert"` sin cambiar la lista; una partida da el mensaje «es una partida»; texto «Los bancos importados duran hasta que recargues la página»; reimportar el mismo `id` no duplica.
- [x] T036 [US3] Ampliar `e2e/banks.spec.ts` con: importar un banco propio (JSON de `e2e/fixtures/banco-propio.json`, crearlo), usar una categoría suya, y un archivo roto con errores visibles; recargar → ya no está. Ejecutar y comprobar que falla.
- [x] T037 [US3] Implementar la importación en `src/features/banks/BankPicker.tsx` (entrada oculta «Archivo de banco», `useBankStore.importText`, alertas) hasta verde T035 y T036.

---

## Phase 6: US4 — Guardar categorías como banco (P2)

**Test independiente**: guardar dos categorías, importar el archivo y obtener las mismas preguntas.

- [x] T038 [P] [US4] Tests en rojo en `src/features/banks/SaveBankDialog.test.tsx`: campos «Título del banco» y «Descripción (opcional)», casillas de categorías todas marcadas, error sin título o sin categorías, errores de validación en español sin descarga (espiar `downloadFile`), éxito descarga JSON válido con nombre de `fileNameFor` y avisa.
- [x] T039 [P] [US4] Test de integración en `src/features/editor/EditorPage.banks.test.tsx`: «Guardar como banco» abre el diálogo y devuelve el foco.
- [x] T040 [US4] Ampliar `e2e/banks.spec.ts` con el ciclo guardar → descargar (`page.waitForEvent('download')`) → importar → categorías idénticas. Ejecutar y comprobar que falla.
- [x] T041 [US4] Implementar `src/features/banks/SaveBankDialog.tsx` e integrar el botón «Guardar como banco» en `src/features/editor/EditorPage.tsx` hasta verde T038–T040.

---

## Phase 7: US5 — Teclado y proyector (P2)

- [x] T042 [P] [US5] Tests en rojo con `user-event` en `src/features/banks/keyboard.test.tsx`: recorrido completo solo con teclado (abrir, elegir banco, Espacio en casillas, añadir, importar, guardar), Tab cíclico, Escape y retorno del foco en ambos diálogos, avisos accesibles.
- [x] T043 [US5] Ampliar `e2e/banks.spec.ts` con el recorrido por teclado y el caso **offline** (`context.setOffline(true)` tras cargar: añadir audio, vídeo e imagen de archivo de «Fiesta multimedia» y que se reproduzcan/estén visibles en `#/jugar`). Ejecutar y comprobar que falla o pasa; anotar cuál.
- [x] T044 [US5] Estilos en `src/features/editor/editor.css` (o `src/features/banks/banks.css`): texto grande, alto contraste, foco visible, tipo en texto, listas legibles a distancia; ajustar los componentes hasta verde T042–T043.

---

## Phase 8: Pulido y cierre

- [x] T045 [P] Actualizar `CLAUDE.md`: estructura de `src/features/banks/` (ya citada pero inexistente), `banks/*.json` ahora con dos bancos y `scripts/validate-banks.ts` con `validateBank`, `src/components/Dialog.tsx`, medios `banco-*` en `public/media/` y regla «los bancos no usan `prueba-*`».
- [x] T046 [P] Revisar y corregir contratos obsoletos de la 003 (`specs/003-game-editor/` si fija «sin bancos» o la lista de botones del editor) y de la 005 (`specs/005-media-playback/` si menciona medios de ejemplo) y enlazar la 007.
- [x] T047 Corregir en `specs/007-banks/research.md` la frase confusa de R8 (la detección es «tiene `rows` o `teams`»).
- [x] T048 Ejecutar `npm test`, `npm run coverage` (dominio ≥ 90 %), `npm run lint`, `npm run typecheck`, `npm run validate:banks`, `npm run build` y `npm run e2e`; corregir lo que falle.
- [x] T049 Ejecutar `npm run format` y, después, `npm run format:check` (Prettier toca los checkboxes de las specs).
- [x] T050 Recorrer el quickstart contra `npm run dev` (script de Playwright, no a mano) y marcar lo comprobado.
- [x] T051 Marcar las tareas hechas en este `tasks.md` y volver a ejecutar `npm run format:check`.
- [x] T052 Redactar el informe honesto en `specs/007-banks/quickstart.md` (sección «Resultados»): qué tests se vieron en rojo antes de implementar (T002, T003, T006–T011, T026–T030, T035–T036, T038–T040, T042–T043), cuáles no, los e2e incluidos, y las decisiones tomadas sin consulta.

---

## Dependencias

- Setup (T001–T005) → Fundacional (T006–T017) → US2 (T018–T025) → US1 (T026–T034) → US3 (T035–T037) → US4 (T038–T041) → US5 (T042–T044) → Pulido.
- US1 necesita los bancos de US2 para su e2e; US3 y US4 dependen de `BankPicker` (US1); US4 puede ir en paralelo a US3 si se separan los archivos de test.
- `EditorPage.tsx` lo tocan T033 y T041: secuencial.

## Paralelo (ejemplos)

- Tests: T002 ∥ T003; T006 ∥ T007 ∥ T008 ∥ T009 ∥ T010 ∥ T011; T026 ∥ T027 ∥ T028.
- Implementación: T013 ∥ T014 ∥ T015 ∥ T016; T019 ∥ T021.

## Estrategia

MVP = Fundacional + US2 + US1. Cada fase deja `npm test` en verde (salvo el rojo deliberado y anotado) y se commitea al terminar la fase.
