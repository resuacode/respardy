---
description: 'Lista de tareas de la feature 004: ventana de presentador'
---

# Tasks: Ventana de presentador

**Input**: documentos de diseño en `specs/004-presenter-window/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/sync-protocol.md](./contracts/sync-protocol.md), [contracts/ui-contract.md](./contracts/ui-contract.md)

**Tests**: OBLIGATORIOS (constitución II). En cada paso el test va **antes** que la implementación y debe fallar (rojo) con `npm test` antes de implementar (verde). Testing Library consulta por rol o texto accesible. No se modifica `src/domain/`. Los tipos `Snapshot`, `Order` y `OrderMessage` se definen según [data-model.md](./data-model.md) (`Snapshot`, `Order`, `OrderMessage`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: paralelizable (archivos distintos, sin dependencias pendientes)
- **[Story]**: historia de [spec.md](./spec.md) (US1–US3)

---

## Phase 1: Setup

- [ ] T001 Crear `src/sync/testUtils.ts` con un canal en memoria (`createMemoryBus()` que devuelve transportes conectados entre sí) y un reloj falso reutilizable, para probar el protocolo sin `BroadcastChannel`

---

## Phase 2: Foundational (bloquea todas las historias)

**⚠️ CRITICAL**: ninguna historia empieza hasta terminar esta fase.

- [ ] T002 [P] Test rojo de los esquemas de mensajes en `src/sync/protocol.test.ts` (acepta cada `t` de [sync-protocol.md](./contracts/sync-protocol.md); descarta basura, tipos desconocidos y `order` mal formadas; `Order` válida solo para las acciones del dominio, `reveal` y `newGame`)
- [ ] T003 Implementar `src/sync/protocol.ts` (esquemas Zod, tipos y constantes: nombre del canal, 300 ms, 2 s, 5 s)
- [ ] T004 [P] Test rojo de `src/sync/transport.test.ts` (el bus en memoria entrega a los demás y no al emisor; `createTransport()` devuelve `null` sin `BroadcastChannel`; `close` deja de recibir)
- [ ] T005 Implementar `src/sync/transport.ts` (interfaz `Transport`, adaptador `BroadcastChannel`, `createTransport()`)
- [ ] T006 Test rojo en `src/store/playStore.test.ts` para `revealed`, `timeLeft`/`timeTotal` y `rev` ([data-model.md](./data-model.md) estado de juego ampliado): `reveal()` pone `revealed`, cualquier acción aplicada, `init`, `start`, `resume` y `newGame` lo reinician, `rev` sube con cada cambio y no con `setTimeLeft`; `applyOrder(order, baseRev)` aplica acciones, `reveal` y `newGame` (solo con partida terminada) y rechaza con mensaje si `baseRev` no coincide o el dominio rechaza
- [ ] T007 Implementar en `src/store/playStore.ts` los campos `revealed`, `timeLeft`, `timeTotal`, `rev` y las acciones `reveal`, `setTimeLeft`, `applyOrder`
- [ ] T008 Test rojo (actualizar los existentes) en `src/features/play/QuestionModal.test.tsx`, `QuestionModal.steal.test.tsx`, `Timer.test.tsx` y `PlayPage.play.test.tsx`: la solución aparece solo cuando `revealed` es verdadero (prop), «Revelar respuesta» llama a `onReveal`, `Timer` informa del tiempo restante con `onTick`, y la partida sigue funcionando igual en `PlayPage`
- [ ] T009 Adaptar `src/features/play/QuestionModal.tsx`, `Timer.tsx` y `PlayPage.tsx` para que `revealed` y el tiempo vivan en el store (el modal recibe `revealed`/`onReveal`; `Timer` vuelca el tiempo con `onTick` → `setTimeLeft`)

**Checkpoint**: la 002 sigue verde con «revelada» y tiempo en el store.

---

## Phase 3: User Story 1 — Juzgar con la respuesta a la vista, sin desvelarla (P1) 🎯 MVP

**Goal**: la ventana del presentador muestra en privado la respuesta y permite acierto, fallo, robo y revelar.

**Independent Test**: con la pantalla de juego y `#/presentador` conectadas, abrir una casilla, ver la respuesta solo en la del presentador, fallo → robo → acierto y revelar (spec US1).

- [ ] T010 [P] [US1] Test rojo `src/sync/leader.test.ts` (FR-008, FR-012): emite `snapshot` al recibir `hello` y en cada cambio del store, con `heartbeat` cada 2 s; aplica `order` con `baseRev` correcto; con `baseRev` obsoleto responde `reject`; el rechazo del dominio llega como `reject`; sin partida emite instantánea con `game: null`; emite `bye` al cerrar
- [ ] T011 [US1] Implementar `src/sync/leader.ts` (controlador sin React sobre `Transport` y el store)
- [ ] T012 [P] [US1] Test rojo `src/sync/presenterLink.test.ts` (FR-013, FR-014, FR-017): `connecting` → `connected` al recibir la instantánea; `hello` al arrancar; `disconnected` a los 5 s sin mensajes o con `bye`; vuelve a `connected` con una nueva; `send(order)` incluye `baseRev` de la última instantánea; `reject` propio deja `error`; sin transporte → `unsupported`
- [ ] T013 [US1] Implementar `src/sync/presenterLink.ts`
- [ ] T014 [P] [US1] Test rojo `src/features/presenter/PresenterPage.test.tsx` (FR-002 a FR-005, FR-007, FR-013): nota «Vista del presentador: no proyectar»; con pregunta abierta, «Respuesta (privada)» con la solución y la opción correcta marcada con texto «✔ Correcta»; «Sin respuesta definida» si falta; «Respuesta mostrada/oculta al público»; «Acierto», «Fallo», «Revelar respuesta» y el grupo «Equipo que roba» envían las órdenes; marcador con el turno resaltado; sin partida, el aviso de [ui-contract.md](./contracts/ui-contract.md) y controles inactivos; desconectado desactiva controles; `reject` se muestra en `role="alert"`
- [ ] T015 [US1] Implementar `src/features/presenter/PresenterPage.tsx`, `PresenterQuestion.tsx`, `usePresenterLink.ts` y `presenter.css` (reutiliza `Scoreboard` y `QuestionBody` de `features/play`; extraer una vista de solo lectura del temporizador si hace falta)
- [ ] T016 [P] [US1] Test rojo `src/features/play/PlayPage.presenter.test.tsx` (FR-006, FR-007, SC-005): con el líder y un presentador conectados por el bus en memoria, el DOM de la pantalla de juego NO contiene la respuesta ni la opción correcta hasta revelar; revelar desde el presentador la muestra en la pantalla de juego; revelar desde la pantalla de juego actualiza al presentador
- [ ] T017 [US1] Crear `src/features/presenter/useLeader.ts` y montarlo en `src/features/play/PlayPage.tsx` (crea el `leader` mientras haya partida; sin cambios visibles todavía) y añadir la ruta `/presentador` en `src/App.tsx`
- [ ] T018 [US1] e2e `e2e/presenter.spec.ts` con dos páginas del mismo contexto: importar la muestra y «Jugar» en la página A, abrir `#/presentador` en B, elegir casilla, comprobar que la respuesta solo está en B, «Fallo» → robo → «Acierto» desde B, revelar desde B y ver la solución en A y el marcador igual en ambas

**Checkpoint**: MVP funcional (SC-001, SC-005).

---

## Phase 4: User Story 2 — Llevar toda la partida desde la ventana del presentador (P2)

**Goal**: control completo y temporizador sincronizado, con botón de apertura.

**Independent Test**: desde la ventana del presentador elegir casilla, saltar, deshacer, pasar turno y ajustar puntos, con el resultado reflejado en ambas (spec US2).

- [ ] T019 [P] [US2] Test rojo en `src/features/presenter/PresenterPage.test.tsx`: elegir casilla envía `selectCell` (casillas usadas deshabilitadas); «Saltar», «Deshacer», «Pasar turno» y el ajuste manual envían sus órdenes con las mismas reglas y mensajes que la 002; con la partida terminada se ve la clasificación con «Deshacer» y «Empezar partida nueva» (`newGame`); el temporizador muestra el valor de la instantánea y «¡Tiempo!» al llegar a 0 sin resolver la casilla (FR-010)
- [ ] T020 [US2] Implementar en `PresenterPage.tsx` el tablero, `Controls`, `ScoreAdjust`, `Standings` y el temporizador de solo lectura
- [ ] T021 [P] [US2] Test rojo en `src/features/play/PlayPage.presenter.test.tsx`: la pantalla de juego tiene el botón «Abrir ventana del presentador» que llama a `window.open` con la URL `#/presentador` y un nombre de ventana fijo (FR-011); el tiempo que ve el presentador sigue al del líder (`timeLeft` se publica cada segundo)
- [ ] T022 [US2] Añadir el botón «Abrir ventana del presentador» en `src/features/play/PlayPage.tsx`; comprobar que `Timer` publica el tiempo en cada tick
- [ ] T023 [P] [US2] Test rojo de teclado en `src/features/presenter/keyboard.test.tsx` (FR-019, SC-007): `user.tab()`/`keyboard` recorre y activa elegir casilla, revelar, acierto, fallo, robo, saltar, deshacer y pasar turno; los controles tienen nombre accesible
- [ ] T024 [US2] Ajustar la UI (`presenter.css`, orden de tabulación, foco visible) hasta que pase T023
- [ ] T025 [US2] Ampliar `e2e/presenter.spec.ts`: elegir casilla, saltar y deshacer desde B con A reflejándolo

---

## Phase 5: User Story 3 — Ventanas que se cierran, recargan o duplican (P3)

**Goal**: robustez ante recargas, cierres y ventanas duplicadas.

**Independent Test**: recargar cada ventana, cerrar y reabrir el presentador, abrir una segunda `#/jugar` (spec US3).

- [ ] T026 [P] [US3] Test rojo en `src/sync/leader.test.ts` (FR-015, SC-006): una pantalla nueva envía `whois`, queda `passive` si responde un líder y `leader` tras 300 ms si no; `takeover` convierte a la anterior en pasiva (emite `bye`, ignora órdenes) y a la nueva en líder; dos presentadores con la misma `baseRev`: solo se aplica la primera orden y la otra recibe `reject`
- [ ] T027 [US3] Implementar el liderazgo (`whois`/`leader`/`takeover`, `role`) en `src/sync/leader.ts`
- [ ] T028 [P] [US3] Test rojo `src/features/play/PassivePlay.test.tsx` y ampliación de `PlayPage.presenter.test.tsx` (FR-015, FR-018): en modo pasivo se ve el título, el aviso «La partida ya está abierta en otra ventana» y «Tomar el control», sin tablero ni controles; «Tomar el control» recarga la partida guardada (`resume()`) y pasa a líder; al cambiar de partida, la instantánea nueva sustituye a la anterior en el presentador sin dejar rastro de respuestas previas
- [ ] T029 [US3] Implementar `src/features/play/PassivePlay.tsx` y conectarlo en `PlayPage.tsx` según `role`
- [ ] T030 [P] [US3] Test rojo en `src/features/presenter/PresenterPage.test.tsx` y `src/sync/presenterLink.test.ts`: recarga/reapertura del presentador recupera la instantánea sin intervención (`hello`); tras recargar el líder el presentador se reconecta con el siguiente `heartbeat` en menos de 3 s (reloj falso); sin `BroadcastChannel`, la ventana del presentador muestra «Este navegador no permite sincronizar ventanas» y `PlayPage` sigue funcionando sola
- [ ] T031 [US3] Ajustar `presenterLink.ts`/`PresenterPage.tsx` hasta que pase T030
- [ ] T032 [US3] Ampliar `e2e/presenter.spec.ts`: recargar B y A en mitad de una pregunta (el marcador no cambia y la respuesta vuelve a estar oculta en A), cerrar y reabrir B, abrir una segunda `#/jugar` (aviso, «Tomar el control»)

---

## Phase 6: Polish & cross-cutting

- [ ] T033 [P] Actualizar `CLAUDE.md` (estructura: `src/sync/`, `src/features/presenter/`; clave de canal sin persistencia) y los contratos de la 002 que mencionen «Revelar respuesta» como estado local (`specs/002-board-play/contracts/ui-contract.md`)
- [ ] T034 Ejecutar `npm test`, `npm run coverage`, `npm run lint`, `npm run typecheck`, `npm run validate:banks`, `npm run build` y `npm run e2e`; corregir lo que falle
- [ ] T035 Recorrer [quickstart.md](./quickstart.md) y marcar las casillas de esta lista; ejecutar `npm run format` y, al final, `npm run format:check`

---

## Dependencies & Execution Order

- Setup → Foundational (T002–T009) → US1 → US2 → US3 → Polish.
- US2 y US3 dependen de US1 (reutilizan `leader.ts`, `presenterLink.ts` y `PresenterPage`); entre sí son independientes.
- Dentro de cada fase: test rojo antes de su implementación.

### Parallel opportunities

- T002/T004 (protocolo y transporte), T010/T012/T014/T016 (tests de US1 sobre archivos distintos), T019/T021/T023 y T026/T028/T030.

## Implementation Strategy

MVP = Setup + Foundational + US1 (SC-001, SC-005). Después US2 (control completo) y US3 (robustez), validando cada historia con su prueba independiente y su paso del e2e.
