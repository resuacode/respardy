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

Acciones del store: `init()`, `dispatch(action: Action): boolean`, `dismissError()`, `newGame()`.

## SavedGame (localStorage)

```ts
interface SavedGame {
  version: 1
  gameId: string
  state: GameState
}
```

Clave: `respardy:play:v1`. Reglas de carga: JSON válido, `version === 1`, `gameId === game.id`, `state.scores` con una entrada numérica por equipo, `state.history` array, `state.turnTeamId` existente. Cualquier fallo ⇒ descartar + `notice`.

## Estado local de UI (no persistido)

- `revealed: boolean` por casilla activa (se reinicia al abrir otra).
- `stealPickerOpen: boolean`.
- Tiempo restante del temporizador (se reinicia al recargar).

## Derivados (siempre del dominio)

- Casilla activa: `state.active`; pregunta: `getQuestion`; quien responde: `getResponder`; candidatos: `getStealCandidates`; usada: `isCellUsed`; puede deshacer: `canUndo`; clasificación: `getRanking`; fin: `state.finished`.
- Botón "Robo": visible si `game.settings.allowSteal` y `getStealCandidates(...)` no está vacío.

## Transiciones de pantalla

`cargando → (errores | tablero)`; `tablero → modal` (selectCell) `→ tablero` (markCorrect/markWrong sin robo/skip); `markWrong` con robo ⇒ el modal sigue abierto con el selector de equipo (`awaitingSteal`); `tablero → clasificación` cuando `state.finished && !state.active`; `clasificación → tablero` (undo) o `→ nueva partida`.
