# Contrato de UI: ventana de presentador

Texto en español; los tests consultan por rol o texto accesible.

## `#/presentador`

- Cabecera: `<h1>` con el título de la partida y, siempre visible, `role="note"` «Vista del presentador: no proyectar».
- Estado de conexión (`role="status"`): «Conectando…», «Conectado», «Desconectado: abre o recarga la pantalla de juego» o «Este navegador no permite sincronizar ventanas». Sin partida conectada: «No hay ninguna partida abierta en la pantalla de juego. Abre la partida en #/jugar» y ningún control activo.
- Marcador (reutiliza `Scoreboard`) y tablero (`Board`, casillas usadas deshabilitadas); elegir casilla envía `selectCell`.
- Pregunta abierta (`role="region"`, nombre «Pregunta abierta»): enunciado, opciones con la correcta marcada con texto «✔ Correcta» y `aria-label`, «Respuesta (privada)» con la solución («Sin respuesta definida» si falta), responsable del turno, temporizador (`role="timer"`) y «Respuesta mostrada al público» / «Respuesta oculta al público».
- Botones: «Revelar respuesta», «Acierto», «Fallo», «Saltar»; con `awaitingSteal`, grupo «Equipo que roba» como en la 002.
- Pie: «Deshacer», «Pasar turno», ajuste manual (`Controls`, `ScoreAdjust`). Partida terminada: `Standings` con «Deshacer» y «Empezar partida nueva».
- Mensajes de órdenes rechazadas en `role="alert"`.
- Todo operable con teclado; foco visible.

## `#/jugar` (cambios)

- Botón «Abrir ventana del presentador» en la cabecera.
- `QuestionModal`: «Revelar respuesta» actúa sobre el store (`revealed`), no sobre estado local.
- Modo pasivo: `<h1>` con el título, `role="alert"` «La partida ya está abierta en otra ventana», botón «Tomar el control»; sin tablero ni controles.
