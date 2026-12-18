# Research: Pantalla de juego

## Estado y orquestación

- **Decisión**: un único store de Zustand (`playStore`) con `{ game, state, error }` y la acción `dispatch(action)`, que llama a `applyAction` y, si `ok`, guarda el nuevo estado; si no, guarda `error = rejection.message`.
- **Rationale**: el dominio ya devuelve `Result`; la UI no reimplementa reglas (FR-013). Los componentes son casi puros: reciben datos y callbacks.
- **Alternativas**: `useReducer` local (no comparte estado con persistencia fácilmente); Redux (innecesario, YAGNI).

## Persistencia

- **Decisión**: envoltorio `{ version: 1, gameId, state }` en `localStorage['respardy:play:v1']`. Se guarda en cada cambio (suscripción al store). Al cargar: `JSON.parse` en try/catch, comprobar versión y `gameId`, y verificar la forma mínima del estado (puntuaciones de todos los equipos, `history` array). Si falla algo, se descarta, se crea un estado inicial y se muestra un aviso.
- **Rationale**: `GameState` es JSON puro (garantía de 001), no hace falta serializador. El `gameId` evita aplicar un estado a otra partida.
- **Alternativas**: IndexedDB (excesivo); guardar solo el historial y reproducirlo (más frágil ante cambios del motor).
- **Nota**: excepción a la constitución VI documentada en el plan.

## Temporizador

- **Decisión**: hook `useCountdown(seconds)` con `setInterval` de 1 s y reinicio cuando cambia la casilla activa. El tiempo es `question.timeLimit ?? game.settings.timerDefault`. No forma parte del `GameState`: al recargar se reinicia (spec, casos límite). Al llegar a 0 muestra "¡Tiempo!" con `role="timer"` y sin acción automática.
- **Alternativas**: guardar el instante de inicio (complica determinismo y no se pidió).

## Modal

- **Decisión**: panel propio con `role="dialog"` y `aria-modal="true"` sobre el tablero, que deja accesible la barra de controles permanentes (deshacer, pasar turno, ajuste). El foco se mueve al panel al abrirlo y se devuelve a la casilla al cerrarlo; Escape no lo cierra y no hay clic fuera. Sin librerías.
- **Rationale**: `<dialog>.showModal()` vuelve inertes los controles de fuera, lo que contradice FR-009 (siempre visibles y operables).
- **Alternativas**: `<dialog>.showModal()` (descartado por lo anterior); librería de modales (dependencia nueva).

## Multimedia y retos

- **Decisión**: `QuestionBody` hace un `switch` exhaustivo sobre `question.type`; audio/vídeo/imagen/reto muestran el enunciado y un `<div role="note">` con "Contenido multimedia disponible próximamente" o "Reto disponible próximamente" (**desde la 005**, audio/vídeo/imagen se reproducen mediante la ranura `media`; **desde la 006** el reto también tiene dinámica y el marcador desaparece). El `secret` y `answer` no se leen salvo `answer` tras revelar. `answer` de un reto no se muestra con el secreto (**desde la 006** el secreto se muestra tras revelar, bajo el encabezado «Secreto»).
- **Rationale**: la 005 y la 006 sustituyen el marcador sin tocar el resto.

## Carga de la partida

- **Decisión**: `exampleGame.json` importado como módulo y pasado por `validateGame` en `loadExampleGame()`. Si falla, `PlayPage` lista `error.location: error.message`.
- **Alternativas**: `fetch` de un JSON en `public/` (añade estado de carga y error de red sin ventaja).

## Accesibilidad y proyector

- Turno: texto "Turno" + borde grueso + escala, y `aria-current="true"` en el equipo en turno.
- Casillas usadas: `<button disabled>` con texto "—"/"Usada" accesible además del estilo atenuado.
- Tamaños con `clamp()` y `vh/vw`; rejilla CSS con `repeat(n, 1fr)` para que 8×8 quepa sin scroll a 1920×1080.

## Pruebas

- Store y persistencia: unitarios (jsdom, `localStorage` real de jsdom).
- Componentes: Testing Library por rol; temporizador con `vi.useFakeTimers()`.
- e2e: Playwright contra el build servido en `/respardy/`.
