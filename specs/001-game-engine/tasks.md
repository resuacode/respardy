---
description: 'Lista de tareas de la feature 001: motor de partida'
---

# Tasks: Motor de partida (Game Engine)

**Input**: documentos de diseño en `specs/001-game-engine/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/)

**Tests**: OBLIGATORIOS. La constitución (principio II) exige TDD: en cada historia, las tareas de test van **antes** que las de implementación y deben **fallar** (rojo) antes de implementar (verde) y refactorizar. Cada test cita su escenario en el nombre (`US1-3: …`, `SC-004: …`).

**Organization**: tareas agrupadas por historia de usuario. Todos los tests del dominio usan el entorno `node` (research R8) y congelan en profundidad las entradas (research R7).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: paralelizable (archivos distintos, sin dependencias pendientes)
- **[Story]**: historia de usuario de [spec.md](./spec.md) (US1–US6)

## Path Conventions

Single project: dominio en `src/domain/`, tests junto al código (`*.test.ts`) y fixtures en `src/domain/__fixtures__/`.

---

## Phase 1: Setup (infraestructura compartida)

**Purpose**: preparar el entorno de test del dominio.

- [x] T001 Configurar Vitest para que `src/domain/**` use el entorno `node` (`test.projects` o `environmentMatchGlobs`) y excluir `src/domain/__fixtures__/**` y `src/domain/index.ts` de la cobertura en vite.config.ts
- [x] T002 [P] Crear el helper `deepFreeze` y un test que verifique que lanza al mutar, en `src/domain/__fixtures__/deepFreeze.ts` y `src/domain/__fixtures__/deepFreeze.test.ts`

---

## Phase 2: Foundational (prerrequisitos bloqueantes)

**Purpose**: tipos base, esquemas estructurales y fixtures que necesitan todas las historias.

**⚠️ CRITICAL**: ninguna historia puede empezar hasta terminar esta fase.

- [x] T003 [P] Test (rojo) y luego implementación de `Result<T,E>`, `ok()` y `err()` según [contracts/domain-api.md](./contracts/domain-api.md) en src/domain/result.test.ts y src/domain/result.ts
- [x] T004 [P] Crear el esquema estructural `MediaSchema` (unión discriminada por `kind`) con los campos de data-model.md `Media.youtube.videoId`, `Media.youtube.start`, `Media.youtube.end`, `Media.file.src`, `Media.file.start` y `Media.file.end` (formas y tipos; las reglas cruzadas se añaden en US2) en src/domain/schema/media.ts
- [x] T005 [P] Crear el esquema `TeamSchema` con data-model.md `Team.id`, `Team.name`, `Team.color` y `Team.members` en src/domain/schema/team.ts
- [x] T006 Crear `QuestionSchema` (unión discriminada por `type`) con los campos comunes data-model.md `Question.points`, `Question.prompt`, `Question.answer` y `Question.timeLimit`, y los propios de data-model.md `Question.choice.options`, `Question.choice.correctIndex`, `Question.audio.media`, `Question.audio.revealSteps`, `Question.video.media`, `Question.image.src`, `Question.challenge.kind` y `Question.challenge.secret`, en src/domain/schema/question.ts (depende de T004)
- [x] T007 Crear `SettingsSchema` (con defaults según data-model.md `Settings.penalizeWrong`, `Settings.allowSteal` y `Settings.timerDefault`), `CategorySchema` (data-model.md `Category.id`, `Category.name`, `Category.mode` y `Category.questions`) y el `GameSchema` estructural (data-model.md `Game.schemaVersion`, `Game.id`, `Game.title`, `Game.rows`, `Game.categories`, `Game.teams` y `Game.settings`), exportando los tipos inferidos `Game`, `Category`, `Question`, `Media`, `Team` y `Settings`, en src/domain/schema/game.ts (depende de T005 y T006)
- [x] T008 Definir los tipos del motor `GameState`, `ActiveCell`, `HistoryEntry`, `Action`, `RejectionCode` y `Rejection` según data-model.md `GameState.*` y `ActiveCell.*` y [contracts/domain-api.md](./contracts/domain-api.md), más `cellKey(categoryId, value)`, en src/domain/engine/types.ts (depende de T007)
- [x] T009 Crear los constructores de fixtures `buildGame(overrides)` (por defecto 2 equipos, 2 categorías por equipo, filas [100, 200] y ajustes por defecto), `buildTeam`, `buildCategory` y `buildQuestion`, y un helper `play(game, actions[])` que encadena `applyAction` y falla el test ante un rechazo inesperado, en `src/domain/__fixtures__/builders.ts` (depende de T007 y T008)

**Checkpoint**: la base está lista y se pueden abordar las historias.

---

## Phase 3: User Story 1 - Jugar una ronda básica y puntuar (Priority: P1) 🎯 MVP

**Goal**: seleccionar una casilla, marcar acierto o fallo (con penalización opcional), cerrar la casilla y rotar el turno.

**Independent Test**: con una partida de 2 equipos y 2×2, se encadenan selecciones con aciertos y fallos y se verifican puntuaciones, casillas usadas y turno.

### Tests for User Story 1 (escribir primero; deben FALLAR) ⚠️

- [x] T010 [P] [US1] Tests `US1-1`: el estado inicial cumple FR-011 (data-model.md `GameState.scores`, `GameState.usedCells`, `GameState.turnTeamId`, `GameState.memberCursor`, `GameState.active`, `GameState.finished` y `GameState.history`) en src/domain/engine/initialState.test.ts
- [x] T011 [P] [US1] Tests `US1-2` a `US1-8` para selectCell, markCorrect y markWrong sin robo: suma, resta con `penalizeWrong` (puntuación negativa permitida), cierre, rotación circular del turno y los rechazos `CELL_USED`, `ACTIVE_CELL_PRESENT`, `UNKNOWN_CELL` y `NO_ACTIVE_CELL` sin cambiar el estado, en src/domain/engine/applyAction.basic.test.ts
- [x] T012 [P] [US1] Test de inmutabilidad y determinismo (FR-025, research R7): aplicar acciones sobre `game` y `state` congelados no lanza, y la misma secuencia da el mismo resultado, en src/domain/engine/purity.test.ts

### Implementation for User Story 1

- [x] T013 [US1] Implementar `createInitialState(game)` en src/domain/engine/initialState.ts (hace pasar T010)
- [x] T014 [US1] Implementar `nextTeamId(game, teamId)` (orden circular de data-model.md `Game.teams`) y la función común `closeCell(game, state)` según "Cierre de casilla" de data-model.md (pasos 1, 3 y 4; la rotación de miembros se completa en US5), en src/domain/engine/turn.ts
- [x] T015 [US1] Implementar los handlers `selectCell`, `markCorrect` y `markWrong` (rama sin robo) con los mensajes de rechazo en español, en src/domain/engine/handlers/selectCell.ts, src/domain/engine/handlers/markCorrect.ts y src/domain/engine/handlers/markWrong.ts
- [x] T016 [US1] Implementar `applyAction(game, state, action)`, que despacha al handler, registra `HistoryEntry { action, before }` solo si la acción se acepta (research R5) y devuelve `Result`, en src/domain/engine/applyAction.ts (hace pasar T011 y T012)
- [x] T017 [P] [US1] Implementar los selectores `getQuestion`, `isCellUsed` y `getResponder` en src/domain/engine/selectors.ts, con sus tests en src/domain/engine/selectors.test.ts

**Checkpoint**: ya se puede jugar una partida básica con aciertos y fallos (MVP del motor).

---

## Phase 4: User Story 2 - Validar partidas y bancos antes de jugar (Priority: P1)

**Goal**: aceptar partidas y bancos válidos y rechazar los inválidos con **todos** los errores en español y su ubicación legible.

**Independent Test**: se validan documentos válidos e inválidos y se comprueban la aceptación o los errores, con su `location`, `message` y `path`.

### Tests for User Story 2 (escribir primero; deben FALLAR) ⚠️

- [x] T018 [P] [US2] Tests `US2-1` y `example`: [contracts/game.example.json](./contracts/game.example.json) y `buildGame()` se validan con `ok: true` y se aplican los defaults de settings, en src/domain/schema/validate.game.test.ts
- [x] T019 [P] [US2] Tests `US2-2`, `US2-6` y casos límite de estructura: falta una pregunta de una fila, sobra una pregunta, filas repetidas o ≤ 0, sin equipos, categorías o filas, nombres o ids vacíos o duplicados y `timerDefault`/`timeLimit` ≤ 0 o no enteros, en src/domain/schema/validate.game.test.ts
- [x] T020 [P] [US2] Tests `US2-3` y `US2-4` de preguntas y fragmentos: menos de 2 o más de 6 opciones, opción vacía, `correctIndex` fuera de rango, `start ≥ end`, `videoId` inválido, `revealSteps` no crecientes o fuera del fragmento, `secret` vacío y color de equipo inválido, en src/domain/schema/validate.question.test.ts
- [x] T021 [P] [US2] Tests `US2-5` (versión ausente o desconocida → un único error que menciona la versión) y `US2-7` (varios errores a la vez se devuelven todos), en src/domain/schema/validate.game.test.ts
- [x] T022 [P] [US2] Tests de formato de mensajes (FR-008, SC-005): la `location` sigue la forma «Categoría N «Nombre» › pregunta de V › campo» y «Equipo N «Nombre» › campo» y los mensajes están en español, en src/domain/schema/messages.test.ts
- [x] T023 [P] [US2] Tests `US2-8` de bancos: un banco válido se acepta, un banco con preguntas inválidas se rechaza con las mismas reglas, `points` duplicados dentro de una categoría se rechazan y no se exigen equipos, en src/domain/schema/validate.bank.test.ts

### Implementation for User Story 2

- [x] T024 [US2] Añadir reglas cruzadas en `superRefine` a `MediaSchema` (data-model.md `Media.youtube.videoId`, `Media.youtube.start`, `Media.youtube.end`, `Media.file.start` y `Media.file.end`) y a `QuestionSchema` (data-model.md `Question.choice.options`, `Question.choice.correctIndex`, `Question.audio.revealSteps` y `Question.challenge.secret`) con mensajes en español, en src/domain/schema/media.ts y src/domain/schema/question.ts
- [x] T025 [US2] Añadir reglas cruzadas a `GameSchema` según data-model.md `Game.rows` (únicos y > 0), `Game.categories` y `Game.teams` (ids y nombres únicos) y `Category.questions` (exactamente un `points` por fila, informando del valor que falta o sobra), con un issue por error y `path` exacto, en src/domain/schema/game.ts
- [x] T026 [US2] Crear `BankSchema` según data-model.md `Bank.schemaVersion`, `Bank.id`, `Bank.title`, `Bank.description` y `Bank.categories` (con `points` únicos por categoría, pero sin exigir filas) y exportar el tipo `Bank`, en src/domain/schema/bank.ts
- [x] T027 [US2] Implementar `formatIssues(issues, input)`, que traduce el `path` a una `location` legible usando los nombres y valores de la entrada, más un mapa de códigos de issue de Zod a español (research R2), en src/domain/schema/messages.ts (hace pasar T022)
- [x] T028 [US2] Implementar `validateGame(input)` y `validateBank(input)` con una comprobación previa de `schemaVersion` (research R3), luego `safeParse` y `formatIssues`, devolviendo `Result<…, ValidationError[]>`, en src/domain/schema/validate.ts (hace pasar T018–T021 y T023)

**Checkpoint**: las partidas y los bancos se validan con errores comprensibles. US1 y US2 juntas forman el MVP completo.

---

## Phase 5: User Story 3 - Robo tras un fallo (Priority: P2)

**Goal**: tras un fallo con robo activado, otros equipos pueden intentarlo hasta que uno acierte o todos fallen.

**Independent Test**: con 3 equipos y el robo activado, se encadenan fallo, robo y acierto o fallo, y se comprueban los puntos, el cierre y el turno.

### Tests for User Story 3 (escribir primero; deben FALLAR) ⚠️

- [x] T029 [P] [US3] Tests `US3-1` a `US3-8`: `awaitingSteal` y `attempted` tras un fallo, robo por otro equipo, acierto en robo (el turno avanza desde `ActiveCell.turnTeamId`, no desde quien robó), fallo en robo con penalización, cierre automático cuando todos fallan, los rechazos `TEAM_ALREADY_TRIED`, `STEAL_DISABLED` y `STEAL_NOT_AVAILABLE`, y saltar durante un robo pendiente; también el caso límite de un solo equipo (nunca hay robo), en src/domain/engine/applyAction.steal.test.ts

### Implementation for User Story 3

- [x] T030 [US3] Ampliar `markWrong` con la rama de robo según data-model.md `ActiveCell.attempted` y `ActiveCell.awaitingSteal` y `Settings.allowSteal`: si quedan candidatos, la casilla sigue activa; si no, se cierra. Archivo: src/domain/engine/handlers/markWrong.ts
- [x] T031 [US3] Implementar el handler `steal { teamId }` (comprueba el ajuste, que haya un robo pendiente, que el equipo exista y que no lo haya intentado ya; asigna `ActiveCell.responderId`) en src/domain/engine/handlers/steal.ts y registrarlo en src/domain/engine/applyAction.ts
- [x] T032 [US3] Implementar el handler `skip` (cierra sin puntuar desde Answering o AwaitingSteal) en src/domain/engine/handlers/skip.ts y `getStealCandidates(game, state)` en src/domain/engine/selectors.ts (hace pasar T029)

**Checkpoint**: el robo funciona y US1/US2 siguen en verde.

---

## Phase 6: User Story 4 - Corregir errores: deshacer, ajustar y gestionar el turno (Priority: P2)

**Goal**: deshacer sin límite, ajustar la puntuación a mano, pasar turno y saltar casilla.

**Independent Test**: se aplica una secuencia de acciones, se deshace paso a paso y cada estado coincide con el anterior.

### Tests for User Story 4 (escribir primero; deben FALLAR) ⚠️

- [x] T033 [P] [US4] Tests `US4-1` a `US4-6`: deshacer N veces restaura el estado exacto, `NOTHING_TO_UNDO` al inicio, `adjustScore` ±delta queda en el historial y es deshacible, `ZERO_ADJUSTMENT`, `UNKNOWN_TEAM`, `passTurn` con o sin casilla activa (`ACTIVE_CELL_PRESENT`), `skip` sin puntos y que una acción rechazada no añade historial, en src/domain/engine/applyAction.corrections.test.ts
- [x] T034 [P] [US4] Test `SC-004` de propiedades: varias semillas fijas generan con un PRNG determinista (mulberry32, definido en el propio test) 100 acciones válidas; al deshacerlas todas se obtiene el estado inicial (`toStrictEqual`), en src/domain/engine/undo.property.test.ts

### Implementation for User Story 4

- [x] T035 [US4] Implementar el handler `undo` (restaura `HistoryEntry.before` y elimina la entrada; no se registra a sí mismo) y `canUndo(state)` en src/domain/engine/handlers/undo.ts y src/domain/engine/selectors.ts
- [x] T036 [P] [US4] Implementar el handler `adjustScore { teamId, delta }` (delta entero ≠ 0, equipo existente, permitido en cualquier estado) en src/domain/engine/handlers/adjustScore.ts
- [x] T037 [P] [US4] Implementar el handler `passTurn` (solo en estado Idle y con la partida en curso) en src/domain/engine/handlers/passTurn.ts y registrar `undo`, `adjustScore` y `passTurn` en src/domain/engine/applyAction.ts (hace pasar T033 y T034)

**Checkpoint**: el presentador puede corregir cualquier error.

---

## Phase 7: User Story 5 - Categorías individuales con rotación de jugadores (Priority: P3)

**Goal**: en las categorías individuales responde un miembro designado que rota dentro de cada equipo.

**Independent Test**: con un equipo de 3 miembros, se juegan varias casillas individuales y se comprueba la rotación circular.

### Tests for User Story 5 (escribir primero; deben FALLAR) ⚠️

- [x] T038 [P] [US5] Tests `US5-1` a `US5-5`: el miembro designado en `selectCell`, la rotación tras acierto, fallo o salto, que las categorías por equipo no rotan, un equipo sin miembros (`member: null`) y el miembro del equipo que roba con el avance de su rotación, en src/domain/engine/applyAction.individual.test.ts

### Implementation for User Story 5

- [x] T039 [US5] Implementar `currentMember(game, state, teamId)` y `advanceMember(game, state, teamId)` según data-model.md `GameState.memberCursor`, `Team.members` y `Category.mode`, en src/domain/engine/turn.ts
- [x] T040 [US5] Integrar la rotación: asignar `ActiveCell.member` en `selectCell` y `steal` y avanzar el cursor al terminar cada intento individual (en el fallo para cada equipo y en el cierre para el último que respondió), en src/domain/engine/handlers/selectCell.ts, src/domain/engine/handlers/steal.ts, src/domain/engine/handlers/markWrong.ts y src/domain/engine/turn.ts (hace pasar T038)

**Checkpoint**: las categorías individuales funcionan.

---

## Phase 8: User Story 6 - Fin de partida y clasificación (Priority: P3)

**Goal**: la partida termina al usar todas las casillas y la clasificación muestra los empates.

**Independent Test**: se completa un tablero pequeño y se comprueban el estado "terminada" y la clasificación con empates.

### Tests for User Story 6 (escribir primero; deben FALLAR) ⚠️

- [x] T041 [P] [US6] Tests `US6-1` y `US6-4`: `finished` al cerrar la última casilla, `GAME_FINISHED` en selectCell y passTurn, `adjustScore` y `undo` permitidos, y que deshacer reabre la partida; también el caso límite de deshacer una partida terminada hasta el estado inicial, en src/domain/engine/applyAction.finish.test.ts
- [x] T042 [P] [US6] Tests `US6-2` y `US6-3` de `getRanking`: A=500, B=300, C=500, D=100 da los puestos 1, 3, 1, 4 en el orden A, C, B, D; empate total; refleja las puntuaciones actuales, en src/domain/engine/ranking.test.ts

### Implementation for User Story 6

- [x] T043 [US6] Asegurar la guarda `GAME_FINISHED` en los handlers no permitidos según la tabla de acciones de data-model.md (data-model.md `GameState.finished`), en src/domain/engine/applyAction.ts
- [x] T044 [US6] Implementar `getRanking(game, state)` (orden descendente, empates 1-1-3, desempate por el orden de data-model.md `Game.teams`) en src/domain/engine/selectors.ts (hace pasar T041 y T042)

**Checkpoint**: todas las historias son funcionales e independientes.

---

## Phase 9: Polish & Cross-Cutting Concerns

- [X] T045 Test `SC-003` de simulación completa: 6 categorías × 5 filas, 4 equipos, con robos, penalización y deshacer. El resultado y la clasificación coinciden con los valores calculados a mano en el propio test. Archivo: src/domain/engine/fullGame.test.ts
- [X] T046 [P] Crear la API pública según [contracts/domain-api.md](./contracts/domain-api.md) (re-exportar solo lo del contrato) en src/domain/index.ts, con un test que verifique que existen las exportaciones del contrato en src/domain/index.test.ts
- [X] T047 [P] Test de rendimiento SC-006: aplicar una acción con un historial de 200 entradas tarda menos de 50 ms, en src/domain/engine/performance.test.ts
- [X] T048 Refactor final: eliminar duplicación entre handlers, revisar los mensajes en español y comprobar que no hay imports de React o DOM en src/domain/ (`grep`)
- [X] T049 Ejecutar la validación de [quickstart.md](./quickstart.md): `npm test`, `npm run coverage` (≥ 90 % en src/domain), `npm run typecheck`, `npm run lint` y `npm run format:check`, y marcar las tareas completadas en specs/001-game-engine/tasks.md

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (1)**: sin dependencias.
- **Foundational (2)**: depende de Setup y **bloquea todas las historias**.
- **US1 (3)** y **US2 (4)**: dependen solo de Foundational y son independientes entre sí (US1 usa fixtures construidos directamente; US2 solo los esquemas).
- **US3 (5)**, **US4 (6)**, **US5 (7)** y **US6 (8)**: dependen de US1 (reducer, `closeCell` y `applyAction`). Entre sí son casi independientes, pero comparten `applyAction.ts`, `selectors.ts` y algunos handlers, así que conviene hacerlas en serie.
- **Polish (9)**: depende de todas las historias.

### User Story Dependencies

```text
Foundational ──▶ US1 ──▶ US3 ──▶ US4 ──▶ US5 ──▶ US6 ──▶ Polish
            └──▶ US2 ────────────────────────────────────▲
```

### Within Each User Story

- Primero los tests (rojo), con `npm test` para confirmar que fallan.
- Después la implementación mínima hasta el verde y luego el refactor.
- Un commit al terminar cada historia con todo en verde.

### Parallel Opportunities

- T002 se puede hacer en paralelo con T001. T003, T004 y T005 son independientes entre sí.
- Dentro de cada historia, todas las tareas de test [P] se pueden escribir en paralelo.
- US1 y US2 se pueden desarrollar en paralelo tras la fase Foundational.
- En US4, T036 y T037 van en paralelo tras T035. En Polish, T046 y T047 van en paralelo.

---

## Parallel Example: User Story 2

```bash
# Escribir en paralelo los tests de US2 (todos deben fallar):
Task: "T018/T019/T021 en src/domain/schema/validate.game.test.ts"
Task: "T020 en src/domain/schema/validate.question.test.ts"
Task: "T022 en src/domain/schema/messages.test.ts"
Task: "T023 en src/domain/schema/validate.bank.test.ts"
```

## Parallel Example: User Story 1

```bash
Task: "T010 en src/domain/engine/initialState.test.ts"
Task: "T011 en src/domain/engine/applyAction.basic.test.ts"
Task: "T012 en src/domain/engine/purity.test.ts"
```

---

## Implementation Strategy

### MVP First (US1 + US2)

1. Fases 1 y 2 (Setup y Foundational).
2. Fase 3 (US1): ya se puede jugar con aciertos y fallos.
3. Fase 4 (US2): validación de partidas y bancos.
4. **Parar y validar**: `npm test` y `npm run coverage`. Con esto ya se puede empezar la feature 002 (tablero).

### Incremental Delivery

US3 (robo), luego US4 (correcciones), US5 (individual), US6 (fin y clasificación) y por último Polish. Cada historia deja la suite en verde y se puede commitear e integrar por separado.

---

## Notes

- [P] = archivos distintos y sin dependencias pendientes.
- Verificar que cada test falla antes de implementar (constitución, principio II).
- Los tests consultan `code` en los rechazos (estable) y comprueban que `message` es una cadena en español no vacía.
- Evitar abstracciones no pedidas (principio VI).
