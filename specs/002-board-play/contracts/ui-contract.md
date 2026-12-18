# Contrato de UI: Pantalla de juego

Contrato que fijan los tests de componentes (consultas por rol o texto accesible). Textos en español.

## Ruta

`/jugar` (HashRouter ⇒ `#/jugar`). La portada enlaza con "Jugar". Desde la 003, sin prop `game` reanuda la partida en curso; si no hay ninguna muestra «No hay ninguna partida en curso» con el enlace «Ir al editor».

## Roles y nombres accesibles

| Elemento                   | Rol                                         | Nombre accesible                                                                                                                                                       |
| -------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Título de la partida       | `heading` nivel 1                           | título de la partida                                                                                                                                                   |
| Cabecera de categoría      | `columnheader`                              | nombre de la categoría                                                                                                                                                 |
| Casilla                    | `button`                                    | `"{categoría} {valor}"`; usada ⇒ `disabled` y nombre `"{categoría} {valor}, usada"`                                                                                    |
| Marcador                   | `list` "Marcador" con `listitem` por equipo | `"{equipo}: {puntos} puntos"` (+ `", turno"` si le toca) y `aria-current="true"`                                                                                       |
| Miembro en turno           | texto                                       | `"Responde: {miembro}"`                                                                                                                                                |
| Modal                      | `dialog`                                    | `"Pregunta de {categoría} por {valor}"`                                                                                                                                |
| Temporizador               | `timer`                                     | `"{n} s"`; a 0, texto `"¡Tiempo!"`                                                                                                                                     |
| Revelar                    | `button`                                    | `Revelar respuesta`                                                                                                                                                    |
| Acierto / Fallo / Saltar   | `button`                                    | `Acierto`, `Fallo`, `Saltar`                                                                                                                                           |
| Robo                       | `button`                                    | `Robo` (abre el grupo `group` "Equipo que roba" con un `button` por candidato)                                                                                         |
| Opciones                   | `list` "Opciones"                           | una por opción                                                                                                                                                         |
| Marcador de posición       | —                                           | **Retirado**: desde la 005 audio/vídeo/imagen se reproducen (specs/005-media-playback) y desde la 006 el reto tiene su dinámica (specs/006-challenges/contracts/ui.md) |
| Deshacer                   | `button`                                    | `Deshacer` (`disabled` si `!canUndo`)                                                                                                                                  |
| Pasar turno                | `button`                                    | `Pasar turno` (siempre habilitado; si el dominio lo rechaza, p. ej. con casilla activa, se muestra su mensaje)                                                         |
| Ajuste manual              | `group` "Ajustar puntos"                    | `combobox` "Equipo", `spinbutton` "Puntos", `button` "Aplicar"                                                                                                         |
| Errores del dominio        | `alert`                                     | `Rejection.message`                                                                                                                                                    |
| Aviso de estado descartado | `status`                                    | texto del aviso                                                                                                                                                        |
| Clasificación              | `heading` "Clasificación" y `table`         | columnas Posición, Equipo, Puntos                                                                                                                                      |
| Nueva partida              | `button`                                    | `Nueva partida`                                                                                                                                                        |

## Reglas de comportamiento

1. La respuesta solo está en el DOM tras pulsar "Revelar respuesta" (en esta pantalla o, desde la 004, en la ventana del presentador); el `secret` de un reto nunca.
2. El modal no se cierra con Escape ni clic fuera; se cierra al cambiar `state.active` a `null`.
3. Cada botón ejecuta exactamente una `Action` del dominio y no hay lógica de turnos o puntos en componentes.
4. Si `applyAction` devuelve `ok: false`, se muestra `message` en un `alert` y el estado no cambia.

## Persistencia

`loadSaved(game)` → `GameState | null` · `loadSavedGame()` → `{ game, state } | null` · `save(game, state)` · `clearSaved()`; ver [data-model.md](../data-model.md).
