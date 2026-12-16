---
description: 'Lista de tareas de la feature 003: editor de partidas'
---

# Tasks: Editor de partidas

**Input**: documentos de diseño en `specs/003-game-editor/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/ui-contract.md](./contracts/ui-contract.md)

**Tests**: OBLIGATORIOS (constitución II). En cada historia los tests van **antes** que la implementación y deben fallar (rojo) con `npm test` antes de implementar (verde). Testing Library consulta por rol o texto accesible, nunca por clases CSS. No se modifica `src/domain/` y no se duplican reglas de validación en la UI.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: paralelizable (archivos distintos, sin dependencias pendientes)
- **[Story]**: historia de [spec.md](./spec.md) (US1–US7)

---

## Phase 1: Setup

- [ ] T001 Mover `src/features/play/exampleGame.json` a `src/features/editor/sampleGame.json` (`git mv`) y actualizar sus importaciones
- [ ] T002 [P] Crear helpers de test en `src/features/editor/testUtils.tsx` (`renderEditor(route)` con `MemoryRouter` y las rutas `/editor`, `/editor/:id`, `/jugar`; reseteo de `draftStore`, `playStore` y `localStorage`)

---

## Phase 2: Foundational (bloquea todas las historias)

**⚠️ CRITICAL**: ninguna historia empieza hasta terminar esta fase.

- [ ] T003 [P] Test rojo de la persistencia de partida en curso v2 (ida y vuelta con instantánea; `loadSaved(game)` solo si `saved.game.id === game.id`; descarta JSON roto, versión desconocida, instantánea inválida; migra `respardy:play:v1` si su `gameId` es el del ejemplo y borra cualquier v1) en `src/store/persistence.test.ts` (actualizar los tests de la 002 a la clave v2)
- [ ] T004 [P] Test rojo de `playStore` (`start(game)` valida, descarta lo guardado y guarda; `start` con partida inválida devuelve `false` y rellena `loadErrors`; `resume()` carga la instantánea o deja `game = null`; `init()` sin argumento = `resume()`) en `src/store/playStore.test.ts`
- [ ] T005 Implementar `respardy:play:v2` según [data-model.md](./data-model.md) (`SavedGameV2`) y la migración v1 en `src/store/persistence.ts`
- [ ] T006 Implementar `start`, `resume` y el nuevo `init` en `src/store/playStore.ts` (sin importar el ejemplo)
- [ ] T007 [P] Test rojo de `PlayPage` sin prop `game` (reanuda la partida guardada; sin partida muestra «No hay ninguna partida en curso» con `link` «Ir al editor»; con prop `game` se comporta como en la 002) en `src/features/play/PlayPage.test.tsx`
- [ ] T008 Adaptar `PlayPage` a `resume()` y al estado vacío en `src/features/play/PlayPage.tsx`
- [ ] T009 [P] Test rojo de `errorAnchors` (`fieldId`; `anchorFor` sube por el path hasta el ancla pintada; `groupErrors`; **SC-002**: una batería de partidas rotas, una por regla del esquema —título vacío, fila repetida/no entera, id/nombre repetidos, color, miembros vacíos, opciones <2 o >6, correcta inexistente, fragmento inicio ≥ fin, videoId, pasos no crecientes o fuera, falta pregunta de una fila, punto sin fila, tipo de reto, secreto, ajustes— no deja ningún error sin ancla) en `src/features/editor/errorAnchors.test.ts`
- [ ] T010 Implementar `fieldId`, `anchorFor` y `groupErrors` (lista cerrada de patrones de [research R3](./research.md)) en `src/features/editor/errorAnchors.ts`
- [ ] T011 [P] Test rojo de `draftOps` (plantilla `newDraftGame()` según [data-model.md](./data-model.md) y válida salvo enunciados vacíos; invariante `questions[i].points === rows[i]` en alta/baja/cambio de fila; mínimos de 1 fila, equipo y categoría; `duplicateGame` con título «(copia)» e ids nuevos distintos y sin compartir referencias; `setQuestionType` conserva `prompt`, `answer`, `timeLimit`, `points` y descarta el resto; opciones 2–6 con `correctIndex` ajustado al quitar; `alignQuestionsToRows`) en `src/features/editor/draftOps.test.ts`
- [ ] T012 Implementar `draftOps` e ids (`newId`: `crypto.randomUUID` recortado con prefijo, con respaldo) en `src/features/editor/draftOps.ts`
- [ ] T013 [P] Test rojo de `draftPersistence` (ida y vuelta; JSON roto o versión desconocida → lista vacía + `problem` y copia del texto en `respardy:drafts:v1:backup` antes de escribir; entradas sueltas ilegibles omitidas y contadas; un borrador **inválido** se carga; fallo de escritura devuelve `false`) en `src/store/draftPersistence.test.ts`
- [ ] T014 Implementar `loadDrafts`/`saveDrafts` (`DraftEntry`, claves de [data-model.md](./data-model.md)) en `src/store/draftPersistence.ts`
- [ ] T015 [P] Test rojo de `draftStore` (`load`; `create` añade la plantilla y la guarda; `update` cambia `updatedAt` y reordena; `duplicate`; `remove`; `saveFailed` si falla la escritura; recarga conserva todo) en `src/store/draftStore.test.ts`
- [ ] T016 Implementar `draftStore` (Zustand) con `load`, `create`, `update`, `duplicate`, `remove` y `dismiss` en `src/store/draftStore.ts`
- [ ] T017 Crear las rutas `/editor` y `/editor/:id` en `src/App.tsx`, el enlace «Editor de partidas» en `src/features/home/HomePage.tsx`, y estilos base legibles en `src/features/editor/editor.css` (el enlace «Jugar» de la portada sigue apuntando a `/jugar`)

**Checkpoint**: persistencia, store y operaciones puras listas y cubiertas; el juego se reanuda desde su instantánea.

---

## Phase 3: User Story 1 - Crear una partida mínima y jugarla (P1) 🎯 MVP

**Goal**: crear, rellenar y jugar una partida propia.

**Independent Test**: crear una partida de 2 equipos y una categoría, rellenar enunciados, «Jugar», elegir casilla, Acierto y comprobar el marcador.

- [ ] T018 [P] [US1] Test rojo de la lista (`heading` «Editor de partidas»; sin partidas: «Aún no tienes partidas»; «Nueva partida» crea y navega a `/editor/:id`) en `src/features/editor/EditorListPage.test.tsx`
- [ ] T019 [P] [US1] Test rojo del formulario básico (muestra título, filas, equipos, ajustes y categoría con preguntas abiertas de la plantilla; escribir en «Título» y «Enunciado» actualiza el borrador; id desconocido muestra «No se encuentra esta partida» con enlace a la lista) en `src/features/editor/EditorPage.test.tsx`
- [ ] T020 [P] [US1] Test rojo de «Jugar» (deshabilitado con errores; habilitado sin ellos; sin partida en curso → `start(game)` y navega a `/jugar` mostrando el título y las categorías propias, no el ejemplo; **la partida jugada es la del editor**) en `src/features/editor/EditorPage.play.test.tsx`
- [ ] T021 [US1] Implementar `EditorListPage` (lista mínima y «Nueva partida») en `src/features/editor/EditorListPage.tsx`
- [ ] T022 [P] [US1] Implementar `Field` (etiqueta, control, `aria-invalid`, `aria-describedby`, «Error: …») en `src/features/editor/Field.tsx`
- [ ] T023 [US1] Implementar `EditorPage` con título, `RowsEditor`, `TeamsEditor` (nombre, color en texto), `SettingsEditor`, `CategoryEditor` y `QuestionEditor` para el tipo abierto en `src/features/editor/EditorPage.tsx`, `RowsEditor.tsx`, `TeamsEditor.tsx`, `SettingsEditor.tsx`, `CategoryEditor.tsx`, `QuestionEditor.tsx` (cada cambio: `draftOps` → `draftStore.update`)
- [ ] T024 [US1] Implementar el botón «Jugar» (validación con `validateGame`, `start`, navegación) en `src/features/editor/EditorPage.tsx`
- [ ] T025 [US1] Test e2e rojo y luego verde: crear partida mínima (título, quitar a 1 fila, un enunciado), «Jugar», casilla, «Revelar respuesta», «Acierto», comprobar marcador y que persiste tras recargar. Si se prueba el robo, recordar que **«Robo» solo aparece tras «Fallo»** en `e2e/editor.spec.ts`

**Checkpoint**: MVP: el editor sustituye al ejemplo como origen de la partida.

---

## Phase 4: User Story 2 - Validación en vivo con errores junto al campo (P1)

**Goal**: mostrar cada error de `validateGame` junto a su campo y bloquear «Jugar».

**Independent Test**: vaciar el título ⇒ error junto al campo; corregir ⇒ desaparece y «Jugar» se habilita.

- [ ] T026 [P] [US2] Test rojo de `ErrorSummary` (`region` «Resumen de errores»: «La partida es válida» / «N errores»; cada `button` «{location}: {message}» enfoca el campo o bloque de su ancla) en `src/features/editor/ErrorSummary.test.tsx`
- [ ] T027 [P] [US2] Test rojo de errores por campo (título vacío, color de equipo mal escrito, fila repetida, nombre de categoría repetido, falta la pregunta de un valor en el bloque de la categoría, enunciado vacío: texto «Error: …», `aria-invalid="true"`, `aria-describedby`; corregir lo quita; **no hay reglas de validación en la UI**: un esquema ajustado en el test mediante un doble de `validateGame` cambia lo mostrado) en `src/features/editor/EditorPage.validation.test.tsx`
- [ ] T028 [US2] Implementar `ErrorSummary` y el enfoque por id en `src/features/editor/ErrorSummary.tsx`
- [ ] T029 [US2] Conectar `groupErrors(validateGame(draft))` (memoizado) a `Field` y a los bloques (filas, equipo, categoría, pregunta), con ids `fieldId(path)` y `tabIndex=-1` en bloques, en `src/features/editor/EditorPage.tsx` y componentes hijos
- [ ] T030 [US2] Anunciar de forma accesible el motivo de «Jugar» deshabilitado (`aria-describedby` al resumen) en `src/features/editor/EditorPage.tsx`

---

## Phase 5: User Story 3 - Gestionar varias partidas guardadas (P1)

**Goal**: lista completa con duplicar, borrar y autoguardado.

**Independent Test**: crear dos partidas, recargar y ver ambas; duplicar una y borrar la otra.

- [ ] T031 [P] [US3] Test rojo de la lista completa (resumen «N categorías», «N equipos», «Válida»/«N errores»; orden por última modificación; «Duplicar {título}» crea «(copia)» independiente; «Borrar {título}» abre `alertdialog`, «Cancelar» no borra y «Borrar» sí; Escape cancela y el foco vuelve al botón) en `src/features/editor/EditorListPage.test.tsx`
- [ ] T032 [P] [US3] Test rojo de autoguardado y recarga (cada cambio persiste aunque haya errores; desmontar y volver a montar conserva; `status` «Guardado»; `saveFailed` ⇒ `alert` con botón «Exportar»; `loadProblem` ⇒ `status` con el aviso) en `src/features/editor/EditorPage.persistence.test.tsx`
- [ ] T033 [P] [US3] Test rojo de la sustitución de partida en curso (misma partida sin cambios ⇒ reanuda sin diálogo; en curso terminada o sin jugadas ⇒ empieza sin diálogo; otra partida o la misma editada con jugadas ⇒ `alertdialog` «Hay una partida en curso» y «Cancelar» no cambia nada; «Empezar partida nueva» descarta y empieza; borrar el borrador no afecta a la partida en curso) en `src/features/editor/EditorPage.replace.test.tsx`
- [ ] T034 [US3] Implementar `ConfirmDialog` (rol `alertdialog`, foco atrapado, Escape = cancelar, devuelve el foco) en `src/features/editor/ConfirmDialog.tsx`
- [ ] T035 [US3] Completar `EditorListPage` (resumen, acciones, confirmación de borrado, avisos) en `src/features/editor/EditorListPage.tsx`
- [ ] T036 [US3] Indicador de guardado y avisos de `saveFailed`/`loadProblem` en `src/features/editor/EditorPage.tsx` y `EditorListPage.tsx`
- [ ] T037 [US3] Implementar la regla de sustitución (misma partida = id y contenido idéntico a la instantánea) con `ConfirmDialog` en el «Jugar» de `EditorPage.tsx` y «Jugar {título}» de `EditorListPage.tsx`

---

## Phase 6: User Story 4 - Formularios por tipo de pregunta (P2)

**Goal**: editar los seis tipos con sus campos propios.

**Independent Test**: cambiar una casilla a «Opciones», añadir opciones, marcar la correcta y validar; repetir con cada tipo.

- [ ] T038 [P] [US4] Test rojo de `QuestionEditor` por tipo (campos de cada tipo según [ui-contract](./contracts/ui-contract.md); cambiar de tipo conserva enunciado, respuesta y tiempo; audio, vídeo, imagen y reto no tienen reproductor ni dinámica) en `src/features/editor/QuestionEditor.test.tsx`
- [ ] T039 [P] [US4] Test rojo de `OptionsEditor` (alta hasta 6 y «Añadir opción» deshabilitado; baja hasta 2; radio «Correcta: opción {k}»; quitar una opción anterior mantiene la correcta; quitar la correcta marca la primera) en `src/features/editor/OptionsEditor.test.tsx`
- [ ] T040 [P] [US4] Test rojo de `MediaFields` (origen YouTube ⇄ archivo o URL; inicio y fin numéricos; pasos de revelado «10, 20»; errores del dominio de fragmento y pasos junto a su campo) en `src/features/editor/MediaFields.test.tsx`
- [ ] T041 [US4] Implementar `OptionsEditor` en `src/features/editor/OptionsEditor.tsx`
- [ ] T042 [US4] Implementar `MediaFields` en `src/features/editor/MediaFields.tsx`
- [ ] T043 [US4] Ampliar `QuestionEditor` a los seis tipos, con tiempo propio opcional (`Question.timeLimit`, vacío = `undefined`) en `src/features/editor/QuestionEditor.tsx`

---

## Phase 7: User Story 5 - Exportar e importar JSON (P2)

**Goal**: copia de seguridad y compartir partidas; la de muestra importable.

**Independent Test**: exportar, borrar, importar y comparar; importar uno inválido y ver los errores.

- [ ] T044 [P] [US5] Test rojo de `exportImport` (serializa con sangría; nombre de archivo a partir del título; `parseImport(text)` → válido con defaults aplicados / errores de `validateGame` / «El archivo no es JSON válido» / «El archivo es demasiado grande» >2 MiB; ida y vuelta idéntica, **SC-004**) en `src/features/editor/exportImport.test.ts`
- [ ] T045 [P] [US5] Test rojo de `draftStore.importText`/`importSample` (válido ⇒ borrador nuevo; id repetido ⇒ nuevo id + `notice`; inválido ⇒ `importErrors` y nada añadido; la muestra se puede importar varias veces) en `src/store/draftStore.test.ts`
- [ ] T046 [P] [US5] Test rojo de la UI (`button` «Importar JSON» con `input` «Archivo JSON»; errores en `alert` «No se ha podido importar»; «Importar partida de muestra»; «Exportar {título}» descarga un `Blob` con el JSON, también con errores y con aviso) en `src/features/editor/EditorListPage.import.test.tsx`
- [ ] T047 [US5] Implementar `exportImport.ts` en `src/features/editor/exportImport.ts`
- [ ] T048 [US5] Implementar `importText`/`importSample` en `src/store/draftStore.ts`
- [ ] T049 [US5] Botones de importar, importar muestra y exportar, y errores de import en `src/features/editor/EditorListPage.tsx` y `EditorPage.tsx`

---

## Phase 8: User Story 6 - Equipos, ajustes y valores de fila (P2)

**Goal**: edición completa de equipos, ajustes y filas con coherencia de casillas.

**Independent Test**: añadir un equipo con miembros, activar el robo y añadir un valor de fila ⇒ cada categoría pide una pregunta más.

- [ ] T050 [P] [US6] Test rojo de `TeamsEditor` (alta/baja con mínimo 1; selector «Elegir color» y texto «Color» sincronizados; miembros: añadir, quitar, subir, bajar; equipo sin miembros válido; nombre de equipo visible aparte del color) en `src/features/editor/TeamsEditor.test.tsx`
- [ ] T051 [P] [US6] Test rojo de `RowsEditor` y modo de categoría (añadir fila crea casilla en cada categoría; cambiar valor actualiza `points`; quitar fila con contenido pide confirmación; mínimo 1; «Modo» individual sin miembros ⇒ error del motor mostrado junto al campo, sin regla propia) en `src/features/editor/RowsEditor.test.tsx`
- [ ] T052 [P] [US6] Test rojo de ajustes y su efecto en juego (`Permitir robo` activo ⇒ tras «Jugar» y **un Fallo**, aparece «Robo»; «Penalizar fallos»; «Tiempo por defecto») en `src/features/editor/SettingsEditor.test.tsx`
- [ ] T053 [US6] Completar `TeamsEditor` (selector de color, miembros) en `src/features/editor/TeamsEditor.tsx`
- [ ] T054 [US6] Completar `RowsEditor`, alta/baja de categorías y confirmaciones con `ConfirmDialog` en `src/features/editor/RowsEditor.tsx` y `CategoryEditor.tsx`
- [ ] T055 [US6] Completar `SettingsEditor` en `src/features/editor/SettingsEditor.tsx`

---

## Phase 9: User Story 7 - Teclado y proyector (P3)

**Goal**: operabilidad completa con teclado y legibilidad.

**Independent Test**: crear una partida mínima solo con teclado.

- [ ] T056 [P] [US7] Test rojo de teclado (orden de Tab lógico; Enter/Espacio en botones; enlace del resumen mueve el foco al campo; diálogos devuelven el foco; **crear y jugar una partida mínima solo con `userEvent.keyboard`/`tab`**; todos los controles con nombre accesible no vacío) en `src/features/editor/keyboard.test.tsx`
- [ ] T057 [US7] Ajustes de foco visible, tamaños y contraste en `src/features/editor/editor.css`; corregir lo que haga fallar T056 en los componentes

---

## Phase 10: Polish y cierre

- [ ] T058 Enmienda PATCH de la constitución (1.0.0 → 1.0.1, principio VI, texto de [plan.md](./plan.md)) con `/speckit-constitution`; actualizar `CLAUDE.md` y la sección «Estructura» si procede
- [ ] T059 [P] Actualizar contratos de la 002 afectados (clave `respardy:play:v2` y `PlayStore.start/resume`) en `specs/002-board-play/data-model.md` y `contracts/ui-contract.md`
- [ ] T060 Ejecutar `npm test`, `npm run coverage` (dominio ≥ 90 %), `npm run lint`, `npm run typecheck`, `npm run validate:banks`, `npm run build` y `npm run e2e`; revisar [quickstart.md](./quickstart.md)
- [ ] T061 Marcar las tareas completadas y ejecutar `npm run format` y después `npm run format:check` (al final, tras editar las specs: las casillas pueden alterar el formato)
- [ ] T062 Commit local en la rama `003-game-editor` (el push lo hace el usuario)

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 (bloquea todo) → US1 (MVP) → US2 y US3 (pueden ir en paralelo tras US1; ambas tocan `EditorPage.tsx`) → US4, US5, US6 (independientes entre sí) → US7 → Polish.
- Dentro de cada fase: tests rojos (`[P]` entre sí) antes de su implementación.
- `EditorPage.tsx` y `EditorListPage.tsx` son puntos de contacto: las tareas que los tocan van en orden de ID.

## Implementation Strategy

1. **MVP** = Fases 1–3: crear, rellenar y jugar.
2. Añadir US2 y US3 (P1) para tener validación y gestión; después US4–US6 y US7.
3. TDD estricto: cada tarea de test se ejecuta con `npm test` y se comprueba que falla antes de implementar.
