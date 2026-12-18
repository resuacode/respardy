---
description: 'Lista de tareas de la feature 002: pantalla de juego'
---

# Tasks: Pantalla de juego (tablero y partida)

**Input**: documentos de diseño en `specs/002-board-play/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/ui-contract.md](./contracts/ui-contract.md)

**Tests**: OBLIGATORIOS (constitución II). En cada historia los tests van **antes** que la implementación y deben fallar (rojo) con `npm test` antes de implementar (verde). Testing Library consulta por rol o texto accesible, nunca por clases CSS. No se modifica `src/domain/`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: paralelizable (archivos distintos, sin dependencias pendientes)
- **[Story]**: historia de [spec.md](./spec.md) (US1–US6)

---

## Phase 1: Setup

- [x] T001 Copiar `src/domain/__fixtures__/game.example.json` a `src/features/play/exampleGame.json` (editar para que incluya: un equipo con `members`, una categoría `individual`, una pregunta `choice`, una `video`, una `challenge` y `allowSteal: true`; filas pequeñas)
- [x] T002 [P] Crear helpers de test en `src/features/play/testUtils.tsx` (`renderPlay()` con `MemoryRouter`, reseteo del store y de `localStorage`, partida mínima de 2 equipos × 2×2)

---

## Phase 2: Foundational (bloquea todas las historias)

**⚠️ CRITICAL**: ninguna historia empieza hasta terminar esta fase.

- [x] T003 [P] Test rojo de la persistencia (`loadSaved` devuelve `null` con JSON roto, otra versión, otro `gameId` o forma inválida; `save`/`loadSaved` ida y vuelta; `clearSaved`) en `src/store/persistence.test.ts`
- [x] T004 [P] Test rojo del store (`init` valida y crea estado; `dispatch` ok actualiza y guarda; `dispatch` rechazada guarda `error` y no cambia el estado; `newGame`; ejemplo inválido rellena `loadErrors`) en `src/store/playStore.test.ts`
- [x] T005 Implementar `loadSaved`/`save`/`clearSaved` según [data-model.md](./data-model.md) (`SavedGame`) en `src/store/persistence.ts`
- [x] T006 Implementar el store (`PlayStore` de [data-model.md](./data-model.md)) con `validateGame`, `createInitialState` y `applyAction` en `src/store/playStore.ts`,; el store importa `exampleGame.json` directamente
- [x] T007 Test rojo de `PlayPage` (muestra `heading` con el título; con ejemplo inválido, lista de errores en `alert` en lugar del tablero) en `src/features/play/PlayPage.test.tsx`
- [x] T008 Crear `PlayPage` (carga, errores, composición vacía), la ruta `/jugar` en `src/App.tsx` y el enlace "Jugar" en `src/features/home/HomePage.tsx`

**Checkpoint**: la ruta carga la partida validada y el store orquesta el dominio.

---

## Phase 3: US1 — Jugar una casilla y puntuar (P1) 🎯 MVP

**Goal**: tablero, marcador básico, modal con temporizador, revelar, acierto y fallo.

**Independent Test**: elegir una casilla, marcar acierto y ver puntos, casilla deshabilitada y turno siguiente.

### Tests (rojos primero)

- [x] T009 [P] [US1] Test de `Board`: una `columnheader` por categoría, un botón por casilla con nombre `"{categoría} {valor}"`, las usadas `disabled` con nombre `"…, usada"`, clic en libre llama a `onSelect` (US1-1, US1-6, FR-001/002) en `src/features/play/Board.test.tsx`
- [x] T010 [P] [US1] Test de `useCountdown`/`Timer` con fake timers: cuenta atrás por segundos, a 0 muestra `¡Tiempo!`, no llama a ninguna acción, se reinicia al cambiar la casilla (US1-7, FR-008) en `src/features/play/Timer.test.tsx`
- [x] T011 [P] [US1] Test de `QuestionModal`: `dialog` con nombre accesible, enunciado, opciones en lista para `choice`, respuesta ausente hasta "Revelar respuesta", tiempo = `timeLimit ?? timerDefault`, Escape no lo cierra (US1-2/3, FR-005/006/017) en `src/features/play/QuestionModal.test.tsx`
- [x] T012 [P] [US1] Test de integración de `PlayPage`: elegir casilla → revelar → "Acierto" suma puntos, casilla usada, turno siguiente y modal cerrado; "Fallo" con `penalizeWrong` resta (US1-4/5) en `src/features/play/PlayPage.play.test.tsx`
- [x] T013 [P] [US1] Test de `Scoreboard`: `list` "Marcador" con un `listitem` por equipo `"{equipo}: {puntos} puntos"`, el equipo en turno con `aria-current` y texto `", turno"`, puntos negativos con signo (US1-1, FR-003) en `src/features/play/Scoreboard.test.tsx`
- [x] T014 [P] [US1] Test e2e: abre `#/jugar`, elige una casilla, revela, marca acierto y comprueba el marcador y la casilla deshabilitada (SC-008) en `e2e/play.spec.ts`

### Implementación

- [x] T015 [P] [US1] Implementar `Board` en `src/features/play/Board.tsx` (usa `isCellUsed` y `getQuestion`; rejilla CSS)
- [x] T016 [P] [US1] Implementar `useCountdown` y `Timer` (`role="timer"`) en `src/features/play/useCountdown.ts` y `src/features/play/Timer.tsx`
- [x] T017 [P] [US1] Implementar `Scoreboard` en `src/features/play/Scoreboard.tsx`
- [x] T018 [US1] Implementar `QuestionBody` (enunciado y opciones; respuesta solo si `revealed`) en `src/features/play/QuestionBody.tsx`
- [x] T019 [US1] Implementar `QuestionModal` (panel `role="dialog"`, foco, revelar, Acierto, Fallo) en `src/features/play/QuestionModal.tsx`
- [x] T020 [US1] Conectar todo en `PlayPage` (selectCell, markCorrect, markWrong; `alert` con `error`) y estilos de proyector (tipografía `clamp()`, alto contraste, 8×8 sin scroll) en `src/features/play/PlayPage.tsx` y `src/features/play/play.css`

**Checkpoint**: MVP jugable; `npm test` y `npm run e2e` en verde.

---

## Phase 4: US2 — Corregir y controlar la partida (P1)

**Goal**: deshacer, pasar turno y ajuste manual siempre visibles.

**Independent Test**: acierto → Deshacer restaura; ajustar −100 cambia el marcador.

- [x] T021 [P] [US2] Test de `Controls` y `ScoreAdjust`: botones visibles también con el modal abierto; "Deshacer" `disabled` sin historial; "Pasar turno" avanza el resaltado; ajuste −100 actualiza; 0 o no entero muestra el mensaje del dominio en `alert` (US2-1…6, FR-009/010/014) en `src/features/play/Controls.test.tsx`
- [x] T022 [P] [US2] Test de integración: acierto + "Deshacer" devuelve marcador, casilla y turno exactos (SC-003); "Pasar turno" con casilla abierta muestra el rechazo y no cambia nada en `src/features/play/PlayPage.controls.test.tsx`
- [x] T023 [P] [US2] Implementar `Controls` (usa `canUndo`) en `src/features/play/Controls.tsx`
- [x] T024 [P] [US2] Implementar `ScoreAdjust` (grupo "Ajustar puntos": "Equipo", "Puntos", "Aplicar") en `src/features/play/ScoreAdjust.tsx`
- [x] T025 [US2] Integrar la barra permanente en `PlayPage` (fuera del modal, siempre accesible) en `src/features/play/PlayPage.tsx`

---

## Phase 5: US3 — Robo y saltar (P2)

- [x] T026 [P] [US3] Test del modal: sin `allowSteal` un fallo cierra la casilla; con él, tras el fallo el grupo "Equipo que roba" ofrece solo `getStealCandidates`; elegir equipo y "Acierto" le suma los puntos; "Saltar" cierra sin puntuar (US3-1…5, FR-007) en `src/features/play/QuestionModal.steal.test.tsx`
- [x] T027 [US3] Implementar el botón selector de equipo que roba (`steal`) y "Saltar" (`skip`), incluido el estado `awaitingSteal` tras un fallo, en `src/features/play/QuestionModal.tsx`

---

## Phase 6: US4 — Marcador, turno y categorías individuales (P2)

- [x] T028 [P] [US4] Test: en categoría `individual` el modal y el marcador muestran `"Responde: {miembro}"`, que cambia en la siguiente casilla de esa categoría; en categoría de equipo solo el equipo; equipo sin miembros solo muestra el equipo (US4-1…3, FR-004) en `src/features/play/Scoreboard.individual.test.tsx`
- [x] T029 [US4] Mostrar el responsable con `getResponder` en `QuestionModal` y `Scoreboard`, y reforzar el resalte del turno (texto + borde + escala, no solo color) en `src/features/play/QuestionModal.tsx`, `src/features/play/Scoreboard.tsx` y `src/features/play/play.css`

---

## Phase 7: US5 — Clasificación final (P2)

- [x] T030 [P] [US5] Test de `Standings`: `table` con Posición/Equipo/Puntos ordenada, empates 1, 1, 3, "Deshacer" vuelve al tablero, "Nueva partida" reinicia y borra lo guardado (US5-1…4, FR-011) en `src/features/play/Standings.test.tsx`
- [x] T031 [US5] Implementar `Standings` con `getRanking` y mostrarla cuando `state.finished && !state.active` en `src/features/play/Standings.tsx` y `src/features/play/PlayPage.tsx`

---

## Phase 8: US6 — Recarga y preguntas con multimedia o reto (P3)

- [x] T032 [P] [US6] Test de integración: puntuar, desmontar y montar de nuevo recupera marcador, casillas, turno y casilla abierta; estado corrupto o de otro `gameId` se descarta con `status` de aviso y partida nueva (US6-1/2, FR-016) en `src/features/play/PlayPage.persistence.test.tsx`
- [x] T033 [P] [US6] Test de `QuestionBody`: audio, vídeo, imagen y reto muestran enunciado y `note` de "próximamente"; el `secret` del reto no está en el DOM ni tras revelar (_superado: la 005 sustituyó el marcador multimedia y la 006 el del reto, que ahora muestra el secreto al revelar_); se puede puntuar (US6-3/4, FR-012, SC-007) en `src/features/play/QuestionBody.placeholder.test.tsx`
- [x] T034 [US6] Cargar el estado guardado al iniciar y guardarlo en cada cambio (suscripción del store), con el aviso de descarte, en `src/store/playStore.ts` y `src/features/play/PlayPage.tsx`
- [x] T035 [US6] Añadir los marcadores de posición por tipo (`switch` exhaustivo sobre `question.type`) en `src/features/play/QuestionBody.tsx`

---

## Phase 9: Polish

- [x] T036 [P] Test de teclado (Tab/Enter recorre tablero, modal y controles; foco visible) en `src/features/play/keyboard.test.tsx` y ajustar foco/estilos (SC-006)
- [x] T037 Ejecutar `npm run coverage`, `npm run lint`, `npm run typecheck`, `npm run format` + `format:check`, `npm run e2e` y `npm run build`; corregir lo que falle
- [x] T038 Marcar las tareas y las casillas de [checklists/requirements.md](./checklists/requirements.md), ejecutar `format:check` al final y hacer el commit local (sin push) en la rama `002-board-play`

---

## Dependencies & Order

- Phase 1 → Phase 2 → historias. US1 y US2 (P1) primero; US3–US5 dependen de US1 (comparten `QuestionModal`, `Scoreboard` y `PlayPage`); US6 depende de Foundational y US1.
- Dentro de cada historia: tests (rojo) → implementación (verde) → refactor.
- Los archivos compartidos (`QuestionModal.tsx`, `PlayPage.tsx`, `Scoreboard.tsx`) se tocan en secuencia, no en paralelo.

## Parallel Example (US1)

T009, T010, T011, T012, T013 y T014 (tests) en paralelo; luego T015, T016 y T017 en paralelo.

## Implementation Strategy

1. MVP: Phases 1–3 (jugar una casilla) y validar con el e2e.
2. Añadir US2 (corrección), luego US3–US5 y US6.
3. Cerrar con Polish y commit local.
