# Investigación: dinámicas de reto

## 1. Quién actúa (dominio)

- **Decisión**: no tocar `src/domain/`. En categorías individuales, `getResponder(state)` ya devuelve `{teamId, member}` con el miembro del turno (lo fija el motor al abrir la casilla). En colectivas devuelve `member: null` y el equipo.
- **Razón**: la regla «quién actúa» ya está implementada y probada (`turn.ts`, `selectors.ts`); el reto solo la consume. El miembro elegido en colectivas es informativo (no afecta a puntuación, FR-008), así que no es estado de dominio.
- **Alternativas**: añadir `actor` a `GameState` → obligaría a migrar `respardy:play:v2`, subiría `rev` y contradice «no se persiste nada nuevo».

## 2. Fase del reto: efímera, fuera de `rev`

- **Decisión**: `challenge: {phase, actor}` en `usePlayStore`, **fuera de `rev`**, publicada en la instantánea (`challenge: ChallengeView | null`, `null` si la casilla abierta no es un reto). Se reinicia en `fresh()` y se conserva en `dispatch` solo si la casilla abierta es la misma (p. ej. tras un fallo que abre el robo), igual que `playback` en la 005.
- **Razón**: es el patrón ya probado de la 005; el fin del tiempo cambia la fase sin invalidar órdenes en vuelo. La pantalla de juego es la única fuente de verdad.
- **Alternativas**: poner la fase en `GameState` (persistiría; rechazada por FR-021); fase solo local por ventana (el presentador no la vería).

## 3. Órdenes: solo tres nuevas

- **Decisión**: `{kind:'challenge', command:'start' | 'finish'}` y `{kind:'challenge', command:'actor', actor: string | null}`. Acierto, fallo, robo, revelar y saltar siguen siendo `action`/`reveal`.
- **Semántica**: `start` en `running`/`judging` y `finish` en `judging` son **no-op correctos** (dos ventanas a la vez, spec US6-2); `finish` en `preparation` y `actor` fuera de `preparation` se rechazan con mensaje en español. `baseRev` se valida como en toda orden (regla 2 de la 004); como las fases no suben `rev`, dos «Empezar» simultáneos llevan el mismo `baseRev` y ambos pasan.
- **Alternativas**: una orden `setPhase` genérica (permite saltos inválidos); separar `action` por tipo de reto (duplica el motor).

## 4. Puerta de fase para Acierto, Fallo y Revelar

- **Decisión**: en el store, `dispatch` rechaza `markCorrect`/`markWrong` y `reveal()` se ignora (y `applyOrder('reveal')` responde con mensaje) cuando la pregunta abierta es un reto y la fase no es `judging`. `skip`, `undo`, `adjustScore`, `steal` no se bloquean. La UI además oculta o desactiva esos botones.
- **Razón**: la regla vale para cualquier vía (botón, orden remota, atajo). El secreto no se puede revelar durante la actuación (FR-007) y no se puede juzgar sin actuar (FR-011).
- **Alternativas**: dejar la puerta solo en la UI (la saltaría una orden remota).

## 5. Privacidad del secreto

- **Decisión**: (a) la pantalla de juego solo pinta el secreto si `revealed`; el enunciado, la etiqueta de tipo, las reglas y los nombres accesibles son fijos y neutros; (b) la ventana del presentador esconde el secreto **y la respuesta privada** del reto tras «Ver secreto»/«Ocultar secreto», con un `useState` local por pregunta (se reinicia por `key` de la sección y al recargar); (c) ningún mensaje del canal lleva información de que el secreto se vea.
- **Cómo se lo enseña a quien actúa (valorado)**: (1) ventana del presentador en su portátil, enseñándola a quien actúa **[elegida]**; (2) susurrarlo; (3) una tercera ventana/vista del actor con enlace propio (más protocolo y pantallas, YAGNI); (4) mostrarlo en el proyector con cuenta atrás (viola el requisito). Sin ventana de presentador, la pantalla de juego no ofrece vía alguna y lo indica (FR-006).
- **Limitación conocida (igual que la 004)**: la partida completa, con el secreto, está en la memoria de ambas ventanas y viaja por el canal; la separación es de presentación, no de seguridad.

## 6. Temporizador propio

- **Decisión**: `ChallengeTimer` usa un contador como `useCountdown` pero que solo corre con `phase === 'running'`; al llegar a 0 pide `finish` al store. Publica `timeLeft`/`timeTotal` como el temporizador actual (el presentador ya los muestra con `TimerView`). En preparación publica el total sin correr. Duración: `question.timeLimit ?? game.settings.timerDefault`.
- **Razón**: reutiliza `TimerView`, `setTimeLeft` y la instantánea. El `Timer` actual cuenta desde que se monta, y el reto debe empezar con «Empezar».
- **Alternativas**: extender `Timer` con un parámetro `paused` (cambia un componente probado de la 002 y complica sus tests); tomar marcas de tiempo absolutas en el store (más estado; el contador por segundo es suficiente).

## 7. Pizarra: ¿canvas, SVG o papel?

- **Decisión de producto**: **hay pizarra** (SVG). Con solo papel, el equipo y el público no ven el dibujo en el proyector y el presentador no puede juzgar a distancia; el coste es pequeño (≈ 120 líneas sin dependencias).
- **Decisión técnica**: `<svg viewBox="0 0 1000 600">` con un `<polyline>` por trazo y Pointer Events (`pointerdown/move/up/cancel`, `setPointerCapture` si existe, `touch-action: none`). Estado = lista de trazos en el componente; funciones puras en `strokes.ts`.
- **Razón frente a canvas**: (a) jsdom no implementa `canvas.getContext`, así que los tests por rol/DOM no podrían comprobar los trazos; con SVG se cuenta `polyline`; (b) el `viewBox` escala solo al redimensionar (edge case de la spec); (c) deshacer es quitar un elemento de la lista, sin redibujar; (d) menos código. El rendimiento es sobrado para decenas de trazos.
- **Alternativas**: canvas (ver arriba); librerías (p. ej. de dibujo a mano alzada) — dependencia sin necesidad (principio VI); sincronizar el dibujo al presentador — más protocolo y más ancho de banda sin valor, porque el presentador ve la proyectada.
- **Un color, un grosor**; sin guardar imagen. Con teclado solo se alcanzan «Deshacer» y «Borrar todo»; se avisa de que sin puntero se puede dibujar en papel.
- **Riesgo**: jsdom no construye `PointerEvent` con `clientX`; los tests de componentes disparan los eventos con coordenadas mediante una utilidad de prueba y el e2e de Playwright comprueba el trazo real con el ratón.

## 8. Robo y actor en el reto

- **Decisión**: tras un fallo con robo activo, la casilla sigue abierta (`awaitingSteal`), la fase se conserva en `judging` y la pizarra sigue visible; el equipo que roba lo juzga el presentador con la acción `steal` existente, sin nuevo temporizador (supuesto de la spec).
- **Actor en colectivas**: `actor` es un nombre de la lista del equipo que responde, validado en `challenge.ts` (puro) y solo en `preparation`; en individuales se rechaza (el motor ya lo fija). Si el equipo no tiene miembros no hay selector.

## 9. Presentador sin pantalla de juego y sin presentador

- Presentador desconectado de la pantalla: sin controles del reto y aviso de la 004 (reutiliza lo que ya hay para el resto de controles).
- Pantalla de juego sin ventana de presentador: puede empezar, terminar, juzgar y saltar, pero el secreto solo sale al revelar; se muestra un aviso para abrir la ventana del presentador (FR-006).

## 10. Marcador y textos de la 002

- El marcador `Reto disponible próximamente` (con `QuestionBody.placeholder.test.tsx` y los textos de `specs/002-board-play`) se elimina. `QuestionBody` deja de tener `PLACEHOLDERS`; el reto aporta su contenido por la misma ranura que `media`.
