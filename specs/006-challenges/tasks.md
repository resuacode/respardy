---
description: 'Lista de tareas de la feature 006: dinámicas de reto'
---

# Tasks: Dinámicas de reto

**Input**: documentos de diseño en `specs/006-challenges/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/sync-protocol-delta.md](./contracts/sync-protocol-delta.md), [contracts/ui.md](./contracts/ui.md)

**Tests**: OBLIGATORIOS (constitución II). En cada paso el test va **antes** que la implementación y debe fallar (rojo) con `npm test` (o `npm run e2e` para los e2e); se anota en la tarea del test que se ha visto en rojo, y después se implementa hasta verde. Testing Library consulta por rol o texto accesible. No se modifica `src/domain/`. Los tipos `ChallengeView` y `ChallengeCommand` se definen según [data-model.md](./data-model.md).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: paralelizable (archivos distintos, sin dependencias pendientes)
- **[Story]**: historia de [spec.md](./spec.md) (US1–US6)

---

## Phase 1: Setup

- [x] T001 [P] Crear `src/features/challenge/testUtils.tsx` con ayudas de prueba: partida con un reto de cada tipo (`imitation`, `drawing`, `mime`) en una categoría colectiva con miembros y otra individual, secreto reconocible `SECRETO-XYZ`, `renderWithChallenge(phase)` y `drawStroke(svg, puntos)` que dispara los eventos de puntero con coordenadas (jsdom no las admite en `PointerEvent`)

---

## Phase 2: Foundational (bloquea todas las historias)

**⚠️ CRITICAL**: ninguna historia empieza hasta terminar esta fase.

- [x] T002 [P] Test rojo en `src/challenge/challenge.test.ts` ([data-model.md](./data-model.md) `ChallengeView.phase`, `ChallengeView.actor` y tabla de transiciones): `INITIAL_CHALLENGE` en `preparation` y sin actor; `applyChallengeCommand` para `start` (preparación → en marcha; no-op en marcha y juicio), `finish` (en marcha → juicio; no-op en juicio; rechazo en preparación con su mensaje), `actor` (acepta miembro de `ctx.members` y `null` en preparación; rechaza no miembro, fuera de preparación y en categoría individual con sus mensajes); `challengeSchema` acepta las tres fases y rechaza una desconocida. Anotar el rojo con `npm test`
- [x] T003 Implementar `src/challenge/challenge.ts` (esquema Zod `ChallengeView`, `ChallengeCommand`, `INITIAL_CHALLENGE`, `applyChallengeCommand`, mensajes en español) sin React ni DOM
- [x] T004 [P] Test rojo en `src/sync/protocol.test.ts` ([sync-protocol-delta.md](./contracts/sync-protocol-delta.md)): `parseMessage` acepta `order` con `kind: 'challenge'` y `command` `start`, `finish` y `actor` (con nombre o `null`), descarta `command` desconocido y `actor` que no sea texto o `null`; acepta `snapshot` con `challenge` (`ChallengeView.phase` solo de las tres fases) y sin él (se lee como `null`). Anotar el rojo
- [x] T005 Implementar en `src/sync/protocol.ts` la orden `challenge` y `challenge` en `Snapshot` (tipos exportados)
- [x] T006 [P] Test rojo en `src/store/playStore.challenge.test.ts` ([data-model.md](./data-model.md) `ChallengeView`, estado en `usePlayStore` y reglas de la puerta; [research.md](./research.md) R2–R4): `challenge` inicial `preparation`; `challengeCommand` aplica las transiciones con el contexto de la pregunta abierta (miembros del equipo que responde, categoría individual o colectiva) y **no sube `rev`**; rechaza si la pregunta abierta no es un reto («La pregunta abierta no es un reto.»); `markCorrect`/`markWrong` por `dispatch` se rechazan fuera de `judging`; `reveal()` se ignora fuera de `judging` y funciona en `judging`; para preguntas que no son reto nada cambia; `challenge` se reinicia al cambiar de casilla, `init`, `start`, `resume`, `newGame`, y **no** con `adjustScore`, `passTurn` ni el `markWrong` que abre el robo; `applyOrder` admite `challenge` con `baseRev` (obsoleta → `STALE_MESSAGE`) y devuelve el mensaje de la puerta para `reveal`. Anotar el rojo
- [x] T007 Implementar en `src/store/playStore.ts`: `challenge`, `challengeCommand`, la puerta en `dispatch`/`reveal`/`applyOrder` y el reinicio selectivo (como `playback`)
- [x] T008 [P] Test rojo en `src/sync/leader.test.ts` y `src/sync/presenterLink.test.ts`: el líder publica una instantánea cuando solo cambia `challenge` y publica `challenge: null` si la casilla no es un reto; el enlace del presentador conserva `challenge` en su vista y expone `sendChallenge(command, actor?)`; una orden `challenge` obsoleta genera `reject`. Anotar el rojo
- [x] T009 Implementar en `src/sync/leader.ts` y `src/sync/presenterLink.ts` (suscripción a `challenge`, publicación, vista y envío de órdenes) y en `src/features/presenter/usePresenterLink.ts` si hace falta exponerlo

**Checkpoint**: reglas, protocolo y store listos; la UI puede construirse encima.

---

## Phase 3: User Story 1 - Dirigir un reto de principio a fin (Priority: P1) 🎯 MVP

**Goal**: jugar un reto de imitación en la pantalla de juego: preparación → «Empezar» → temporizador → juicio → acierto/fallo → revelar.

**Independent Test**: abrir un reto, «Empezar», agotar un tiempo corto, «Acierto» y comprobar puntos; el secreto solo tras «Revelar respuesta».

- [x] T010 [P] [US1] Test rojo en `src/features/challenge/ChallengeTimer.test.tsx` con `vi.useFakeTimers`: en `preparation` muestra el total y no cuenta; en `running` cuenta cada segundo y publica `timeLeft`/`timeTotal` con `onTick`; al llegar a 0 llama a `onTimeUp` una sola vez; fuera de `running` no cuenta. Anotar el rojo
- [x] T011 [US1] Implementar `src/features/challenge/ChallengeTimer.tsx` (contador que solo corre en `running`, reutiliza `TimerView` de `src/features/play/Timer.tsx`)
- [x] T012 [P] [US1] Test rojo en `src/features/challenge/ChallengeControls.test.tsx`: «Empezar» solo en preparación, «Terminar ya» solo en marcha, ninguno en juicio; cada botón llama a `onCommand`; la fase se anuncia en `role="status"` («Preparación», «En marcha», «Juicio»); botones accesibles por rol y nombre. Anotar el rojo
- [x] T013 [US1] Implementar `src/features/challenge/ChallengeControls.tsx` (compartido por juego y presentador) y estilos en `src/features/challenge/challenge.css` (botones grandes, foco visible, legible en proyector)
- [x] T014 [P] [US1] Test rojo en `src/features/play/QuestionModal.challenge.test.tsx` y actualización de `src/features/play/QuestionBody.placeholder.test.tsx` (el marcador «Reto disponible próximamente» ya **no** existe): el modal de un reto muestra enunciado, fase, temporizador parado y «Empezar»; no muestra «Acierto», «Fallo» ni «Revelar respuesta» hasta el juicio; «Empezar» → «En marcha» y el tiempo corre; «Terminar ya» y el fin del tiempo llevan a «Juicio»; en juicio «Acierto» suma los puntos del `getResponder`; «Fallo» con robo abre «Equipo que roba» y conserva el juicio; «Saltar» está siempre; en juicio «Revelar respuesta» muestra el secreto. Anotar el rojo
- [x] T015 [US1] Implementar `src/features/challenge/ChallengeStage.tsx` (enunciado, fase, temporizador, controles y secreto revelado), integrarlo en `src/features/play/QuestionModal.tsx` (para `question.type === 'challenge'` sustituye al `Timer` y condiciona «Acierto»/«Fallo»/«Revelar respuesta» a `judging`) y eliminar `PLACEHOLDERS` de `src/features/play/QuestionBody.tsx`
- [x] T016 [US1] Pasar `onTimeUp` del temporizador a `challengeCommand('finish')` y `setTimeLeft` a la instantánea en `ChallengeStage`; comprobar T010–T014 en verde con `npm test`

**Checkpoint**: un reto se juega completo desde la pantalla de juego.

---

## Phase 4: User Story 2 - El secreto lo ve solo quien actúa (Priority: P1)

**Goal**: el secreto no está en la pantalla de juego antes de revelar y el presentador lo muestra bajo demanda de forma local.

**Independent Test**: reto con `SECRETO-XYZ`: ausente en el DOM de `#/jugar` en todas las fases (texto y atributos) con y sin presentador; en la ventana del presentador solo tras «Ver secreto».

- [x] T017 [P] [US2] Test rojo en `src/features/play/PlayPage.challengePrivacy.test.tsx` (patrón de `PlayPage.mediaPrivacy.test.tsx`): en preparación, en marcha y juicio el texto `SECRETO-XYZ` y la respuesta no aparecen en `document.body.innerHTML` (ni en `aria-label`, `title`, `alt`) de la pantalla de juego, con y sin transporte de presentador; tras «Revelar respuesta» el secreto aparece una vez; se ve el aviso «El secreto solo se ve en la ventana del presentador…». Anotar el rojo (el aviso aún no existe)
- [x] T018 [US2] Implementar en `ChallengeStage` el aviso `role="note"` y asegurar que el secreto solo se pinta con `revealed` (de [contracts/ui.md](./contracts/ui.md))
- [x] T019 [P] [US2] Test rojo en `src/features/presenter/PresenterPage.challenge.test.tsx`: con un reto abierto el secreto y la respuesta no están en la ventana hasta pulsar «Ver secreto» (con la advertencia visible); «Ocultar secreto» los oculta; cambiar de pregunta y remontar la ventana los oculta; pulsar «Ver secreto»/«Ocultar secreto» no envía ningún mensaje por el transporte falso. Anotar el rojo (hoy el secreto se ve siempre)
- [x] T020 [US2] Implementar en `src/features/presenter/PresenterQuestion.tsx` el bloque «Respuesta (privada)» del reto con `useState` local `secretVisible` (según [data-model.md](./data-model.md) «Estado local de la ventana del presentador»), y actualizar los tests existentes de `PresenterPage.test.tsx` que esperaban «Secreto:» visible

**Checkpoint**: el secreto no se filtra.

---

## Phase 5: User Story 3 - Quién actúa: individual o por equipo (Priority: P1)

**Goal**: se anuncia quién actúa; en colectivas se puede indicar el miembro.

**Independent Test**: reto individual anuncia el miembro del turno; reto colectivo permite elegir miembro y se ve en ambas ventanas.

- [x] T021 [P] [US3] Test rojo en `src/features/challenge/ChallengeControls.actor.test.tsx` y en `QuestionModal.challenge.test.tsx`: individual → «Actúa: Nombre (Equipo)» sin selector; colectiva con miembros → «Actúa: Equipo» y `select` «Quién actúa» con los miembros y «Sin indicar»; elegir miembro lo muestra («Actúa: Ana (Equipo)»); equipo sin miembros → sin selector; el selector desaparece al empezar. Anotar el rojo
- [x] T022 [US3] Implementar el selector en `ChallengeControls`/`ChallengeStage` usando `getResponder` y `ChallengeView.actor`, y `challengeCommand('actor', …)`
- [x] T023 [P] [US3] Test rojo en `src/features/presenter/PresenterPage.challenge.test.tsx`: la ventana muestra quién actúa y permite elegir el miembro (envía la orden `challenge` con `actor` y `baseRev`); tras empezar el selector ya no está. Anotar el rojo
- [x] T024 [US3] Implementar el selector y el texto «Actúa:» en `PresenterQuestion.tsx` con `ChallengeControls`

---

## Phase 6: User Story 4 - Dibujo y mímica: el equipo adivina (Priority: P2)

**Goal**: cada tipo muestra su regla; el flujo es el mismo.

**Independent Test**: abrir un reto de cada tipo y ver su etiqueta y regla; el flujo de la US1 funciona igual.

- [x] T025 [P] [US4] Test rojo en `src/features/challenge/ChallengeStage.kinds.test.tsx` ([contracts/ui.md](./contracts/ui.md)): etiqueta y regla distintas para `imitation`, `drawing` y `mime`, sin el secreto; con robo activo en juicio el contenido del reto sigue visible. Anotar el rojo
- [x] T026 [US4] Implementar etiquetas y reglas en `ChallengeStage.tsx`

---

## Phase 7: User Story 5 - Pizarra en pantalla para el dibujo (Priority: P2)

**Goal**: pizarra SVG con puntero, «Deshacer trazo» y «Borrar todo», solo en marcha.

**Independent Test**: reto de dibujo: trazar en marcha, deshacer, borrar; bloqueada en preparación y juicio.

- [x] T027 [P] [US5] Test rojo en `src/features/challenge/strokes.test.ts` ([data-model.md](./data-model.md) «Trazos»): `startStroke`, `extendStroke`, `undoStroke` (quita el último; vacío no falla), `clearStrokes`, inmutabilidad, `toViewBox` con rect normal y de tamaño 0. Anotar el rojo
- [x] T028 [US5] Implementar `src/features/challenge/strokes.ts` (puro)
- [x] T029 [P] [US5] Test rojo en `src/features/challenge/Whiteboard.test.tsx` con `drawStroke`: en `running` un trazo añade un `polyline` en el SVG de nombre «Pizarra de dibujo»; «Deshacer trazo» quita el último; «Borrar todo» vacía; en `preparation` y `judging` no se dibuja y los botones están deshabilitados; el trazo cancelado (`pointercancel`) conserva lo dibujado; el texto de ayuda («Dibuja con el ratón, el dedo o un lápiz. Sin puntero, dibuja en papel.») está presente; foco por teclado en los dos botones. Anotar el rojo
- [x] T030 [US5] Implementar `src/features/challenge/Whiteboard.tsx` (SVG `viewBox` 1000×600, Pointer Events con `setPointerCapture` si existe, `touch-action: none`, trazos en estado local) y estilos
- [x] T031 [P] [US5] Test rojo en `src/features/play/QuestionModal.challenge.test.tsx`: la pizarra solo aparece en `drawing`; los trazos se descartan al cambiar de casilla y se conservan al abrir el robo; ningún `snapshot` publicado contiene trazos (el objeto publicado no tiene claves nuevas aparte de `challenge`). Anotar el rojo
- [x] T032 [US5] Integrar `Whiteboard` en `ChallengeStage` (`drawing`) con `disabled = phase !== 'running'`

---

## Phase 8: User Story 6 - Controlar el reto desde la ventana del presentador y con teclado (Priority: P2)

**Goal**: completar un reto solo desde la ventana del presentador y con teclado.

**Independent Test**: dos ventanas con transporte falso; el reto completo desde el presentador se refleja en la pantalla.

- [x] T033 [P] [US6] Test rojo en `src/features/presenter/PresenterPage.challenge.test.tsx`: la ventana muestra fase y temporizador (`timeLeft`); «Empezar» y «Terminar ya» envían órdenes `challenge` con `baseRev`; «Acierto»/«Fallo»/«Revelar respuesta» están deshabilitados fuera de juicio; sin pantalla de juego conectada no hay controles del reto y se ve el aviso de la 004; una orden rechazada muestra el mensaje en español. Anotar el rojo
- [x] T034 [US6] Implementar en `PresenterQuestion.tsx` y `PresenterPage.tsx` la fase, los controles, el estado de los botones de juicio y el paso de `challenge` y las órdenes
- [x] T035 [P] [US6] Test rojo de integración en `src/features/play/PlayPage.challenge.test.tsx` (líder + presentador sobre un transporte en memoria, como `PlayPage.presenter.test.tsx`): «Empezar» desde el presentador pone la pantalla en «En marcha»; dos «Empezar» simultáneos dan el mismo resultado; una orden con `baseRev` obsoleto se rechaza; recargar la pantalla de juego devuelve a «Preparación» y no escribe claves nuevas en `localStorage`. Anotar el rojo
- [x] T036 [US6] Corregir lo que revele T035 en `playStore`/`leader` hasta verde
- [x] T037 [P] [US6] Test rojo de teclado en `src/features/challenge/keyboard.test.tsx` (patrón de `src/features/play/keyboard.test.tsx`): el orden de tabulación recorre selector, «Empezar»/«Terminar ya», «Deshacer trazo», «Borrar todo», «Revelar respuesta», «Acierto», «Fallo», «Saltar», y Enter/Espacio los activa. Anotar el rojo si falla; si ya pasa por usar controles nativos, decirlo en el informe

---

## Phase 9: E2E y partida de muestra

- [x] T038 [P] Añadir a `src/features/editor/sampleGame.json` (si encaja) o a una partida de prueba en `e2e/challenge.spec.ts` un reto de imitación, uno de dibujo y uno de mímica con `timeLimit` corto (3 s) y secretos reconocibles; ajustar los tests del editor que cuenten preguntas de la muestra
- [x] T039 Test e2e en `e2e/challenge.spec.ts` (Playwright, **escrito antes de cerrar la UI** y ejecutado con `npm run e2e`; si no se llega a ver en rojo, se informa): reto de mímica completo con las dos ventanas (secreto ausente en `#/jugar`, «Ver secreto» en el presentador, «Empezar» desde el presentador, «Terminar ya», «Revelar respuesta», «Acierto» y puntos) y reto de dibujo con ratón real (trazo, «Deshacer trazo», «Borrar todo», bloqueada en juicio)
- [x] T040 Hacer pasar `e2e/challenge.spec.ts` y los e2e existentes (`presenter.spec.ts`, `play.spec.ts`, `media.spec.ts`)

---

## Phase 10: Polish y documentación

- [x] T041 [P] Actualizar `specs/004-presenter-window/contracts/sync-protocol.md` y `specs/005-media-playback/contracts/sync-protocol-delta.md` con `challenge` en la instantánea, la orden `challenge` y las reglas de la puerta ([contracts/sync-protocol-delta.md](./contracts/sync-protocol-delta.md))
- [x] T042 [P] Actualizar `specs/002-board-play/contracts/ui-contract.md`, `specs/002-board-play/research.md`, `specs/002-board-play/tasks.md` y `specs/005-media-playback/spec.md`/`tasks.md` donde citan «Reto disponible próximamente» como marcador vigente, dejando nota de que lo sustituye la 006
- [x] T043 [P] Actualizar `CLAUDE.md` (carpetas `src/challenge/` y `src/features/challenge/`, `challenge` fuera de `rev`, pizarra SVG local) y `.specify/` solo si la estructura lo exige
- [x] T044 Revisar `src/domain/` sin cambios (`git diff main -- src/domain` vacío) y que no hay claves nuevas en `localStorage` ni dependencias nuevas (`git diff main -- package.json` vacío)
- [x] T045 Puerta final: `npm test`, `npm run coverage` (dominio ≥ 90 %), `npm run lint`, `npm run typecheck`, `npm run validate:banks`, `npm run build`, `npm run e2e`; después `npm run format` y, al final, `npm run format:check` (Prettier toca los checkboxes de las specs)
- [x] T046 Recorrer [quickstart.md](./quickstart.md) y marcar todas las tareas como completadas en este fichero _(sin recorrido manual en el navegador: los pasos 2–9 están cubiertos por los e2e y los tests de integración)_

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 (bloquea todo) → US1 → US2 y US3 (sobre `ChallengeStage` y `PresenterQuestion`; pueden ir en paralelo salvo los ficheros compartidos) → US4 → US5 → US6 → Phase 9 → Phase 10.
- US1 es el MVP. US5 (pizarra) depende de `ChallengeStage` (US1) y de la fase `running`.
- T041–T043 son independientes entre sí; T045 va siempre el último (T046 después).

## Parallel Example

- Fase 2: T002, T004, T006 y T008 (tests rojos en ficheros distintos) pueden escribirse a la vez; las implementaciones T003, T005, T007 y T009 van tras su test.
- Fase 3: T010, T012 y T014 en paralelo.
- Fase 10: T041, T042 y T043 en paralelo.

## Implementation Strategy

1. Fase 2 y US1 → reto jugable (MVP).
2. US2 y US3 (P1) → privacidad y actor.
3. US4, US5, US6 (P2) → reglas por tipo, pizarra y presentador/teclado.
4. E2E, documentación y puerta final.

Cada commit deja `npm test` en verde (test rojo y su implementación en el mismo commit).
