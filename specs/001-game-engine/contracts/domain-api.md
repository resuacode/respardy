# Contract: API pública de `src/domain`

Es lo que consumirán las features 002–006. Todo se importa desde `src/domain/index.ts`. Lo que no aparece aquí es interno.

## Tipos

```ts
type Result<T, E> = { ok: true; value: T } | { ok: false; error: E }

// Definición (inferidos de los esquemas Zod)
type Game, Category, Question, Media, Team, Settings, Bank
type QuestionType = 'open' | 'choice' | 'audio' | 'video' | 'image' | 'challenge'

// Validación
interface ValidationError {
  location: string   // "Categoría 2 «Música» › pregunta de 300 › opciones"
  message: string    // "Debe haber al menos 2 opciones"
  path: (string | number)[]  // ruta técnica, para resaltar campos en el editor
}

// Juego
type GameState, ActiveCell, HistoryEntry
type Action =
  | { type: 'selectCell'; categoryId: string; value: number }
  | { type: 'markCorrect' }
  | { type: 'markWrong' }
  | { type: 'steal'; teamId: string }
  | { type: 'skip' }
  | { type: 'passTurn' }
  | { type: 'adjustScore'; teamId: string; delta: number }
  | { type: 'undo' }

type RejectionCode =
  | 'GAME_FINISHED' | 'UNKNOWN_CELL' | 'CELL_USED' | 'ACTIVE_CELL_PRESENT'
  | 'NO_ACTIVE_CELL' | 'AWAITING_STEAL' | 'STEAL_DISABLED' | 'STEAL_NOT_AVAILABLE'
  | 'TEAM_ALREADY_TRIED' | 'UNKNOWN_TEAM' | 'ZERO_ADJUSTMENT' | 'INVALID_ADJUSTMENT'
  | 'NOTHING_TO_UNDO'
// AWAITING_STEAL: acierto/fallo con un robo pendiente (nadie responde).
// INVALID_ADJUSTMENT: ajuste no entero.

interface Rejection { code: RejectionCode; message: string } // message en español

interface RankingEntry { teamId: string; name: string; score: number; position: number }
```

## Funciones

| Función                                | Devuelve                          | Notas                                                                         |
| -------------------------------------- | --------------------------------- | ----------------------------------------------------------------------------- |
| `validateGame(input: unknown)`         | `Result<Game, ValidationError[]>` | aplica los valores por defecto de `settings`; devuelve todos los errores      |
| `validateBank(input: unknown)`         | `Result<Bank, ValidationError[]>` | mismas reglas de pregunta y fragmento                                         |
| `createInitialState(game: Game)`       | `GameState`                       | supone una `game` ya validada                                                 |
| `applyAction(game, state, action)`     | `Result<GameState, Rejection>`    | pura; no muta las entradas; un rechazo no cambia nada                         |
| `getRanking(game, state)`              | `RankingEntry[]`                  | ordenado por puntuación desc.; empates 1, 1, 3; desempate por orden de equipo |
| `getStealCandidates(game, state)`      | `string[]` (teamIds)              | vacío si no hay robo posible                                                  |
| `getResponder(state)`                  | `{ teamId, member } \| null`      | quién responde la casilla activa                                              |
| `getQuestion(game, categoryId, value)` | `Question \| undefined`           |                                                                               |
| `isCellUsed(state, categoryId, value)` | `boolean`                         |                                                                               |
| `canUndo(state)`                       | `boolean`                         |                                                                               |

## Garantías

- **Determinismo**: el mismo `(game, state, action)` produce siempre el mismo resultado.
- **Inmutabilidad**: las entradas no se modifican y el estado devuelto es un objeto nuevo.
- **Serializable**: `Game` y `GameState` son JSON puro (sin `Set`, `Map`, `Date` ni funciones).
- **Undo exacto**: `applyAction(g, s1, undo)` tras `s1 = applyAction(g, s0, a)` devuelve un estado profundamente igual a `s0`.

Ver un ejemplo de partida válida en [game.example.json](./game.example.json).
