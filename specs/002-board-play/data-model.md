# Data Model: Pantalla de juego

Los tipos de partida y estado vienen de `src/domain` (ver [001 data-model](../001-game-engine/data-model.md)). Esta feature solo añade estado de UI y persistencia.

## PlayStore (Zustand)

| Campo        | Tipo                | Notas                                                                      |
| ------------ | ------------------- | -------------------------------------------------------------------------- |
| `game`       | `Game \| null`      | validada con `validateGame`; `null` mientras carga                         |
| `state`      | `GameState \| null` | de `createInitialState` o recuperado                                       |
| `loadErrors` | `ValidationError[]` | no vacío si el ejemplo es inválido                                         |
| `notice`     | `string \| null`    | aviso de estado guardado descartado                                        |
| `error`      | `string \| null`    | mensaje de la última `Rejection`; se limpia con la siguiente acción válida |

Acciones del store: `init(input?)`, `dispatch(action: Action): boolean`, `dismissError()`, `newGame()`. La feature 003 añade `start(game)` y `resume()`; `init()` sin argumento equivale a `resume()` (ya no hay partida de ejemplo por defecto).

## SavedGame (localStorage) — actualizado por la 003

```ts
interface SavedGame {
  version: 2
  game: Game // instantánea de la partida
  state: GameState
}
```

Clave: `respardy:play:v2`. Reglas de carga: JSON válido, `version === 2`, `validateGame(game)` correcto y `state` con forma coherente (una puntuación numérica por equipo, `history` y `usedCells` array, `turnTeamId` existente). Cualquier fallo ⇒ descartar + `notice`. `loadSaved(game)` solo devuelve el estado si `saved.game.id === game.id`. La clave `respardy:play:v1` (002 original) se migra si era la del ejemplo y se borra; ver [003 research R1](../003-game-editor/research.md).

## Estado local de UI (no persistido)

- `revealed: boolean` por casilla activa (se reinicia al abrir otra). Desde la 004 vive en el store de juego (`revealed`, junto a `timeLeft`, `timeTotal` y `rev`) para compartirlo con la ventana del presentador; no se persiste.
- `stealPickerOpen: boolean`.
- Tiempo restante del temporizador (se reinicia al recargar).

## Derivados (siempre del dominio)

- Casilla activa: `state.active`; pregunta: `getQuestion`; quien responde: `getResponder`; candidatos: `getStealCandidates`; usada: `isCellUsed`; puede deshacer: `canUndo`; clasificación: `getRanking`; fin: `state.finished`.
- Botón "Robo": visible si `game.settings.allowSteal` y `getStealCandidates(...)` no está vacío.

## Transiciones de pantalla

`cargando → (errores | tablero)`; `tablero → modal` (selectCell) `→ tablero` (markCorrect/markWrong sin robo/skip); `markWrong` con robo ⇒ el modal sigue abierto con el selector de equipo (`awaitingSteal`); `tablero → clasificación` cuando `state.finished && !state.active`; `clasificación → tablero` (undo) o `→ nueva partida`.
