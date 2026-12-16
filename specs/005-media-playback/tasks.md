---
description: 'Lista de tareas de la feature 005: reproducción multimedia'
---

# Tasks: Reproducción multimedia

**Input**: documentos de diseño en `specs/005-media-playback/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/sync-protocol-delta.md](./contracts/sync-protocol-delta.md), [contracts/ui.md](./contracts/ui.md)

**Tests**: OBLIGATORIOS (constitución II). En cada paso el test va **antes** que la implementación y debe fallar (rojo) con `npm test` (o `npm run e2e` para los e2e) antes de implementar (verde). Testing Library consulta por rol o texto accesible. No se modifica `src/domain/`. Los tipos `PlaybackView`, `PlaybackRequest`, `MediaCommand` y `Clip` se definen según [data-model.md](./data-model.md).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: paralelizable (archivos distintos, sin dependencias pendientes)
- **[Story]**: historia de [spec.md](./spec.md) (US1–US5)

---

## Phase 1: Setup

- [x] T001 Generar `public/media/prueba-tono.wav` (tono de 440 Hz, 8 s, 8 kHz, mono, 8 bits) y `public/media/prueba-imagen.svg` (< 1 KB, sin texto) con un script puntual fuera del repo; comprobar que pesan < 70 KB
- [x] T002 [P] Crear `src/media/testUtils.ts` con un `MediaEngine` falso (registra llamadas, reloj controlable con `setTime`, `emitEnded`, `emitError`, `blockPlay`) y una fábrica falsa reutilizable por los tests de componentes

---

## Phase 2: Foundational (bloquea todas las historias)

**⚠️ CRITICAL**: ninguna historia empieza hasta terminar esta fase.

- [x] T003 [P] Test rojo en `src/media/clip.test.ts`: `getClip(question, step)` ([data-model.md](./data-model.md) `Clip`: `start`, `limit`, `stepCount`) para archivo con y sin `start`/`end`, YouTube, audio con `revealSteps` (límite = paso `k`; el último paso manda aunque `end` sea mayor) y pista fuera de rango (se acota al último paso); `fileUrl(src, base)` (relativa → `base + src`, `http(s)` intacta, sin barras dobles); `youtubePlayerVars(origin)` (sin controles, sin relacionados, sin teclado, sin anotaciones)
- [x] T004 Implementar `src/media/clip.ts` con esas funciones puras (sin React ni DOM)
- [x] T005 [P] Test rojo en `src/media/controller.test.ts` con el motor falso y `vi.useFakeTimers`: `createClipController` ([research.md](./research.md) R4): desde `idle` salta al inicio y suena; pausa al alcanzar el límite (consulta cada 100 ms, margen < 0,5 s) y pasa a `ended`; `pause`/`play` continúa; `replay` salta al inicio; `extend` con el límite nuevo continúa desde donde terminó si estaba `ended` o `playing` y solo cambia el límite si estaba `idle`/`paused`; sin límite espera al `ended` nativo; `play` bloqueado informa `blocked`; `destroy` para el bucle; informa el estado con `PlaybackView.status` y `PlaybackView.blocked`
- [x] T006 Implementar `src/media/engine.ts` (interfaz `MediaEngine`, `MediaLoadError` con mensaje en español) y `src/media/controller.ts`
- [x] T007 [P] Test rojo en `src/sync/protocol.test.ts` ([sync-protocol-delta.md](./contracts/sync-protocol-delta.md)): `parseMessage` acepta `order` con `kind: 'media'` y cada `command` (y `nextStep` con `fromStep`), descarta `command` desconocido o `fromStep` no entero, y acepta `snapshot` con `playback` (`PlaybackView.status` solo de los cinco valores) y sin él (se lee como `null`)
- [x] T008 Implementar en `src/sync/protocol.ts` la orden `media` y `playback` en `Snapshot` (tipos `PlaybackView`, `MediaCommand` exportados)
- [x] T009 Test rojo en `src/store/playStore.test.ts` ([data-model.md](./data-model.md) `PlaybackView`, transiciones y reglas de validación; [research.md](./research.md) R3): `playback` inicial `idle`/paso 0; `mediaCommand` genera una petición (`PlaybackRequest.id` creciente) y no sube `rev`; rechaza sin pregunta multimedia, `nextStep` en la última pista o con `fromStep` distinto; `nextStep` sube `PlaybackView.step`; `reportPlayback` guarda estado, bloqueo y error; `playback` se reinicia al cambiar la casilla activa, `init`, `start`, `resume`, `newGame`, y **no** con `adjustScore`, `passTurn` ni `markWrong` que abre el robo ni `reveal`; `applyOrder` admite `media` con `baseRev` y rechaza la obsoleta
- [x] T010 Implementar en `src/store/playStore.ts`: `playback`, `playbackRequest`, `mediaCommand`, `reportPlayback` y el reinicio selectivo; `applyOrder` para `kind: 'media'`
- [x] T011 [P] Test rojo en `src/sync/leader.test.ts` y `src/sync/presenterLink.test.ts`: el líder publica una instantánea cuando solo cambia `playback`; el enlace del presentador conserva `playback` en la vista; una orden `media` recibida por el líder se aplica y una obsoleta genera `reject`
- [x] T012 Implementar en `src/sync/leader.ts` y `src/sync/presenterLink.ts` (suscripción a `playback`, publicación y vista)

**Checkpoint**: protocolo, store y controlador listos y probados; la 002 y la 004 siguen verdes.

---

## Phase 3: User Story 1 - Reproducir audio o vídeo en la pantalla proyectada (Priority: P1) 🎯 MVP

**Goal**: audio y vídeo (archivo propio y YouTube) se reproducen en `#/jugar` con «Reproducir» explícito, respetando el fragmento.

**Independent Test**: abrir una pregunta de audio con `prueba-tono.wav`, pulsar «Reproducir», comprobar que se detiene en el fin y que «Repetir fragmento» reinicia.

- [x] T013 [US1] Test e2e rojo en `e2e/media.spec.ts` (US1): partida con una pregunta de audio `media/prueba-tono.wav` (`start` 1, `end` 3), abrir la casilla en `#/jugar`, ver «Pulsa Reproducir…», pulsar «Reproducir», esperar «Reproduciendo» y luego «Fragmento terminado», y «Repetir fragmento» vuelve a «Reproduciendo». Comprobar que **falla** con `npm run e2e` (aún no hay reproductor)
- [x] T014 [P] [US1] Test rojo en `src/media/htmlEngine.test.ts` (elemento `<audio>`/`<video>` con `play`/`pause`/`currentTime` simulados): `play` resuelve `started`; `NotAllowedError` → `blocked`; el evento `error` → `onError` con el mensaje en español; `ended` nativo → `onEnded`; `seek` y `time`
- [x] T015 [US1] Implementar `src/media/htmlEngine.ts`
- [x] T016 [P] [US1] Test rojo en `src/media/youtubeEngine.test.ts` con un `YT` global falso: inyecta el script una sola vez; crea el reproductor con `host` `youtube-nocookie`, `playerVars` de `clip.ts` y `videoId`; `play` → `started` al recibir `PLAYING`; sin `PLAYING` en 1,5 s → `blocked`; `seek`/`pause`/`time`; `destroy` destruye el reproductor
- [x] T017 [US1] Implementar `src/media/youtubeEngine.ts` (tipos mínimos de `YT` declarados a mano; sin dependencias)
- [x] T018 [P] [US1] Test rojo en `src/features/media/MediaControls.test.tsx` ([ui.md](./contracts/ui.md)): botón «Reproducir»/«Pausar» según `PlaybackView.status`, «Repetir fragmento», texto de estado (`role="status"`), ayuda de autoplay solo en `idle` cuando se pide, operables con teclado (Enter/Espacio) y todos con nombre accesible
- [x] T019 [US1] Implementar `src/features/media/MediaControls.tsx`
- [x] T020 [P] [US1] Test rojo en `src/features/media/MediaStage.test.tsx` (motor falso por contexto): audio y vídeo de archivo muestran «Reproducir» y la ayuda, y nada suena hasta pulsarlo; «Reproducir» arranca en el inicio y se detiene en el límite; «Pausar» y «Repetir fragmento»; desmontar la pregunta destruye el motor y para el sonido; vídeo de YouTube: la cubierta opaca está salvo en `playing` y el audio de YouTube nunca muestra imagen
- [x] T021 [US1] Implementar `src/features/media/engineContext.tsx` (fábrica de motores por defecto: archivo → `htmlEngine`, YouTube → `youtubeEngine`), `useClipPlayer.ts` (ejecuta cada `PlaybackRequest` una vez y llama a `reportPlayback`), `MediaStage.tsx` y `media.css`
- [x] T022 [P] [US1] Test rojo: sustituir `src/features/play/QuestionBody.placeholder.test.tsx` por `QuestionBody.media.test.tsx` (audio/vídeo/imagen **ya no** muestran «Contenido multimedia disponible próximamente»; el reto sí mantiene su marcador) y en `QuestionModal.test.tsx` (la pregunta de audio abierta muestra el reproductor con «Reproducir»)
- [x] T023 [US1] Implementar en `src/features/play/QuestionBody.tsx` la ranura `media` (la pantalla de juego pasa `MediaStage`; sin ranura no se pinta nada) y conectar `QuestionModal.tsx`; los controles de `MediaStage` llaman a `mediaCommand` del store
- [x] T024 [US1] Ejecutar `npm run e2e -- media` y comprobar que T013 pasa a verde

**Checkpoint**: US1 completa: una pregunta de audio o vídeo suena en la pantalla de juego con los controles de la propia pantalla.

---

## Phase 4: User Story 2 - Controlar desde la ventana del presentador (Priority: P1)

**Goal**: el presentador reproduce, pausa, repite y ve el estado desde `#/presentador`, con aviso si el navegador bloquea el sonido.

**Independent Test**: con las dos ventanas, «Reproducir» en el presentador suena en la proyectada y ambos muestran el estado.

- [x] T025 [US2] Test e2e rojo en `e2e/media.spec.ts` (US2): primero habilitar el sonido pulsando «Reproducir» en la pantalla de juego, pausar, y desde el presentador «Reproducir», «Pausar» y «Repetir fragmento» se reflejan en ambas ventanas (estado igual); cambiar de pregunta deja el estado «Detenido». Falla antes de implementar
- [x] T026 [P] [US2] Test rojo en `src/features/presenter/PresenterPage.media.test.tsx` (canal en memoria, líder real y motor falso): la ventana del presentador muestra controles y estado de la pregunta multimedia, cada botón envía la orden `media` correcta y se refleja en el estado; con `blocked` muestra el aviso de [ui.md](./contracts/ui.md); desconectado desactiva los controles; en una pregunta no multimedia no hay controles; no se reproduce nada en la ventana del presentador
- [x] T027 [P] [US2] Test rojo en `src/features/media/MediaStage.test.tsx` (ampliar): si el motor devuelve `blocked`, el estado pasa a `paused` con `PlaybackView.blocked` y el aviso; un clic real en «Reproducir» lo desbloquea y limpia el aviso; una orden obsoleta o repetida (dos `play` seguidos) no rompe el estado
- [x] T028 [US2] Implementar en `src/features/presenter/PresenterQuestion.tsx` y `PresenterPage.tsx` los controles (`MediaControls` con `send({kind:'media', …})`) y el estado; `useClipPlayer.ts` gestiona `blocked`
- [x] T029 [US2] Ejecutar `npm test` y `npm run e2e -- media`: T025–T027 en verde

**Checkpoint**: US1 + US2 funcionan juntas.

---

## Phase 5: User Story 5 - La solución no se filtra por el contenido multimedia (Priority: P1)

**Goal**: ningún texto visible ni nombre accesible de la pantalla de juego desvela la respuesta antes de revelar; YouTube sin título ni sugerencias.

**Independent Test**: preguntas multimedia con respuesta reconocible (también en `src`): el DOM de la pantalla de juego no la contiene hasta «Revelar respuesta».

- [x] T030 [US5] Test de regresión en `src/features/play/PlayPage.mediaPrivacy.test.tsx`: para audio, vídeo (archivo y YouTube) e imagen con `answer` y `src`/`prompt` neutro, ni `document.body.textContent` ni los nombres accesibles (`getAllByRole`, `aria-label`, `alt`, `title`) contienen la respuesta antes de revelar, con el presentador conectado y sin él; tras «Revelar respuesta» aparece y los controles siguen operativos; el iframe de YouTube usa `host` `youtube-nocookie`, `controls: 0`, `rel: 0` y un `title` neutro. **Puede nacer en verde** (la neutralidad se implementó en US1): se comprueba que falla rompiendo a propósito un nombre accesible (poner la respuesta en el `alt`) y se revierte
- [x] T031 [US5] Test e2e en `e2e/media.spec.ts` (US5): con el presentador conectado, la respuesta de una pregunta de audio no está en el DOM de la pantalla de juego hasta revelar
- [x] T032 [US5] Corregir en `src/features/media/MediaStage.tsx` y `MediaControls.tsx` cualquier filtración que detecten T030–T031 (si no hay ninguna, anotarlo en el commit)

**Checkpoint**: las tres historias P1 cumplen el contrato de privacidad.

---

## Phase 6: User Story 3 - Pistas progresivas en audio (Priority: P2)

**Goal**: «Siguiente pista» amplía el audio paso a paso; la pantalla indica «Pista k de N».

**Independent Test**: pregunta con tres pasos: reproducir (se detiene en el primero), «Siguiente pista» continúa hasta el segundo, y en la última pista el botón queda desactivado.

- [x] T033 [P] [US3] Test rojo en `src/features/media/MediaControls.test.tsx` (ampliar): «Pista k de N» y «Siguiente pista» solo con pistas; desactivado en la última; sin pistas no hay controles de pista
- [x] T034 [P] [US3] Test rojo en `src/features/media/MediaStage.test.tsx` (ampliar): con pasos 3, 5 y 7 y fragmento desde 1, el motor se detiene en 3, tras «Siguiente pista» continúa hasta 5 sin volver a 1, y «Repetir fragmento» reproduce de 1 al límite de la pista actual; el control nunca permite pasar del límite
- [x] T035 [P] [US3] Test rojo en `src/features/presenter/PresenterPage.media.test.tsx` (ampliar): «Siguiente pista» envía `fromStep` con la pista vista y dos pulsaciones desde dos presentadores avanzan solo una pista; en la última queda desactivado
- [x] T036 [US3] Implementar lo que falte en `src/features/media/MediaControls.tsx`, `useClipPlayer.ts` y `src/features/presenter/PresenterQuestion.tsx`
- [x] T037 [US3] Test e2e rojo en `e2e/media.spec.ts` (US3) con `revealSteps` y comprobar que pasa tras T036 (el estado «Pista 2 de 3» se ve en ambas ventanas y «Siguiente pista» se desactiva en la última)

---

## Phase 7: User Story 4 - Imágenes y fallos de carga (Priority: P2)

**Goal**: la imagen se muestra; los fallos de carga producen un mensaje claro y la partida sigue.

**Independent Test**: imagen de prueba visible; archivo inexistente → mensaje, «Reintentar» y «Acierto» funciona.

- [x] T038 [P] [US4] Test rojo en `src/features/media/MediaStage.test.tsx` (ampliar): imagen con `alt` «Imagen de la pregunta» y sin controles de reproducción; `error` de imagen o motor → `status: 'error'` con el mensaje de [research.md](./research.md) R7 (`role="alert"`) y «Reintentar»; «Reintentar» recrea el motor/imagen y limpia el error; el error de YouTube (códigos 2, 5, 100, 101, 150) y el tiempo de espera de 10 s sin script producen sus mensajes
- [x] T039 [P] [US4] Test rojo en `src/features/play/PlayPage.mediaError.test.tsx`: con un fallo de carga, «Acierto», «Fallo», «Saltar» y «Revelar respuesta» siguen funcionando y el marcador se actualiza; el presentador (canal en memoria) ve el error y «Reintentar»
- [x] T040 [US4] Implementar en `src/features/media/MediaStage.tsx` (imagen, `onError`, `Reintentar`), `useClipPlayer.ts` (errores a `reportPlayback`) y los mensajes en `src/media/engine.ts` / `youtubeEngine.ts`
- [x] T041 [US4] Test e2e rojo en `e2e/media.spec.ts` (US4): una imagen `media/prueba-imagen.svg` se ve en la pantalla de juego; una de audio con archivo inexistente muestra el error en ambas ventanas, y «Acierto» desde el presentador suma los puntos. Comprobar que pasa tras T040

---

## Phase 8: Polish y transversales

- [ ] T042 [P] Añadir a `src/features/editor/sampleGame.json` (y a `src/domain/__fixtures__/game.example.json` solo si no rompe tests; si rompe, dejar el fixture) una pregunta de imagen y otra de audio con `media/prueba-*`; actualizar los tests y e2e que cuenten preguntas de la partida de muestra
- [ ] T043 [P] Actualizar `CLAUDE.md` (carpetas `src/media/` y `src/features/media/`, `playback` en el protocolo y en el store) y los contratos obsoletos: `specs/004-presenter-window/contracts/sync-protocol.md` (nota de la orden `media` y de `playback`), `specs/004-presenter-window/contracts/ui-contract.md` (si lista marcadores de multimedia) y los textos de `specs/002-board-play` que mencionen el marcador de audio/vídeo/imagen
- [ ] T044 Revisión de teclado y proyector en `src/features/media/media.css`: foco visible, botones grandes, alto contraste, estados por texto; comprobar con `e2e/media.spec.ts` que «Reproducir» se alcanza con el tabulador y se acciona con Enter
- [ ] T045 Ejecutar `npm test`, `npm run coverage` (dominio ≥ 90 %), `npm run lint`, `npm run typecheck`, `npm run validate:banks`, `npm run build` y `npm run e2e`; corregir lo que falle
- [ ] T046 Ejecutar `npm run format` y después `npm run format:check` (Prettier toca los checkboxes de las specs); marcar `[x]` las tareas hechas
- [ ] T047 Registrar en el informe final qué tests nacieron en rojo y cuáles no, y que la reproducción con YouTube real **no** se ha verificado en esta sesión (sin internet en los tests); dejar el paso manual de [quickstart.md](./quickstart.md) para el usuario

---

## Dependencias y orden

- Setup → Foundational → historias. Dentro de Foundational: clip → controlador → protocolo → store → líder/enlace.
- US1 (MVP) antes de US2 (los controles compartidos nacen en US1). US5 depende de US1. US3 y US4 dependen de US1 y son independientes entre sí; US3 también de US2 para el control remoto.
- Cada test rojo (T013, T014, …) se escribe y se ve fallar antes de su implementación.

## Paralelismo

- Foundational: T003, T005, T007 y T011 en paralelo (archivos distintos).
- US1: T014, T016, T018, T020 y T022 en paralelo; sus implementaciones dependen de cada test.
- US3 (T033–T035) y US4 (T038–T039) en paralelo entre sí tras US2.

## Estrategia

MVP = Setup + Foundational + US1 (audio y vídeo suenan con los botones de la pantalla de juego). Después US2 (control remoto), US5 (privacidad como regresión), US3 (pistas) y US4 (imagen y errores). Un commit por tarea de implementación con los tests en verde.
