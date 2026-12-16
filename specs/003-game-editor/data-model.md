# Data Model: Editor de partidas

`Game`, `Question`, `Team`, `Settings`, `ValidationError` vienen de `src/domain` ([001](../001-game-engine/data-model.md)). Esta feature añade estado de UI, persistencia de borradores y la instantánea de la partida en curso.

## Draft (en memoria y en `localStorage`)

```ts
interface DraftEntry {
  game: Game // con forma de Game; puede ser inválido
  createdAt: number // epoch ms
  updatedAt: number
}
```

Orden de la lista: `updatedAt` descendente. `game.id` identifica el borrador.

## DraftStore (Zustand, `src/store/draftStore.ts`)

| Campo         | Tipo                         | Notas                                                           |
| ------------- | ---------------------------- | --------------------------------------------------------------- |
| `drafts`      | `DraftEntry[]`               | cargados en `load()`                                            |
| `loadProblem` | `string \| null`             | aviso de datos ilegibles / versión desconocida / entradas fuera |
| `saveFailed`  | `boolean`                    | último guardado falló                                           |
| `importErrors`| `ValidationError[]`          | errores del último import (vacío si no hay)                     |
| `notice`      | `string \| null`             | p. ej. "id repetido: importada como copia"                      |

Acciones: `load()`, `create(): id`, `update(id, game)`, `duplicate(id): id`, `remove(id)`, `importText(text): id \| null`, `importSample(): id`, `dismiss()`.

## Operaciones puras de edición (`src/features/editor/draftOps.ts`)

`newDraftGame()`, `duplicateGame(game)`, `setTitle`, `addRow/removeRow/setRow(i, value)`, `addTeam/removeTeam/updateTeam`, `addMember/removeMember/moveMember`, `setSetting`, `addCategory/removeCategory/updateCategory`, `setQuestionType(cat, q, type)`, `updateQuestion`, `addOption/removeOption/setCorrect`, `setMediaKind`, `alignQuestionsToRows(game)`.

Reglas del editor (no de validez): mantener `questions[i].points === rows[i]`; no dejar menos de 1 fila, 1 equipo o 1 categoría; 2–6 opciones; al cambiar de tipo se conservan `prompt`, `answer`, `timeLimit`, `points`.

Plantilla de partida nueva: título "Partida nueva", `rows` [100, 200, 300], equipos "Equipo 1" `#e53935` y "Equipo 2" `#1e88e5`, una categoría "Categoría 1" (modo `team`) con tres preguntas abiertas de enunciado vacío, ajustes por defecto del dominio.

## Errores → campo

`fieldId(path: (string|number)[]): string` = `'f-' + path.join('-')`. `anchorFor(path)` devuelve el path del ancla pintada más cercana (ver [research R3](./research.md)). `groupErrors(errors): Map<string, ValidationError[]>` por id de ancla.

## Estado de UI no persistido

Confirmación de borrado/sustitución abierta, resultado del import, foco del resumen.

## PlayStore (cambios sobre la 002)

Se añaden `start(game: unknown): boolean` (valida, descarta lo guardado, crea el estado y guarda) y `resume(): void` (carga la instantánea; si no hay, `game = null`). `init(input)` sin argumento equivale a `resume()`.

## SavedGame v2 (`respardy:play:v2`)

```ts
interface SavedGameV2 {
  version: 2
  game: Game // instantánea; se revalida con validateGame al cargar
  state: GameState
}
```

Reglas de carga: JSON válido, `version === 2`, `validateGame(game)` ok, y las comprobaciones de forma de `state` de la 002. Cualquier fallo ⇒ descartar + aviso. `loadSaved(game)` (usado por `init(input)`) devuelve el estado solo si `saved.game.id === game.id`.

## Almacenamiento: claves

| Clave                              | Contenido                       | Feature |
| ---------------------------------- | ------------------------------- | ------- |
| `respardy:drafts:v1`               | `{ version: 1, drafts }`        | 003     |
| `respardy:drafts:v1:backup`        | texto ilegible original         | 003     |
| `respardy:play:v2`                 | `SavedGameV2`                   | 003     |
| `respardy:play:v1`                 | obsoleta; migrada y borrada     | 002     |
