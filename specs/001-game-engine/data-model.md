# Data Model: Motor de partida (001)

Los tipos se infieren de los esquemas Zod. Esta es la forma lógica.

## Definición (estática)

### Game

| Campo           | Tipo       | Reglas                                                                      |
| --------------- | ---------- | --------------------------------------------------------------------------- |
| `schemaVersion` | `1`        | obligatorio; cualquier otro valor → error de versión                        |
| `id`            | string     | no vacío                                                                    |
| `title`         | string     | no vacío (tras recortar espacios)                                           |
| `rows`          | number[]   | ≥ 1; enteros > 0; sin repetidos; el orden define las filas                  |
| `categories`    | Category[] | ≥ 1; `id` y `name` únicos (el nombre sin distinguir mayúsculas ni espacios) |
| `teams`         | Team[]     | ≥ 1; `id` y `name` únicos; el orden define los turnos                       |
| `settings`      | Settings   | se aplican valores por defecto si faltan campos                             |

### Category

| Campo       | Tipo                     | Reglas                                                                            |
| ----------- | ------------------------ | --------------------------------------------------------------------------------- |
| `id`        | string                   | no vacío, único en la partida                                                     |
| `name`      | string                   | no vacío                                                                          |
| `mode`      | `'team' \| 'individual'` | por defecto `'team'`                                                              |
| `questions` | Question[]               | en Game: exactamente un `points` por cada valor de `rows` (ni de más ni de menos) |

### Question (unión discriminada por `type`)

Campos comunes: `points` (entero > 0), `prompt` (string no vacío), `answer?` (string), `timeLimit?` (entero > 0, en segundos).

| `type`      | Campos propios                                               | Reglas                                                      |
| ----------- | ------------------------------------------------------------ | ----------------------------------------------------------- |
| `open`      | —                                                            | —                                                           |
| `choice`    | `options: string[]`, `correctIndex: number`                  | 2–6 opciones no vacías; `0 ≤ correctIndex < options.length` |
| `audio`     | `media: Media`, `revealSteps?: number[]`                     | pasos estrictamente crecientes y dentro de `(start, end]`   |
| `video`     | `media: Media`                                               | —                                                           |
| `image`     | `src: string`                                                | no vacío                                                    |
| `challenge` | `kind: 'imitation' \| 'drawing' \| 'mime'`, `secret: string` | `secret` no vacío                                           |

> Con `correctIndex` la regla "exactamente una correcta" se cumple por construcción.

### Media (unión discriminada por `kind`)

| `kind`    | Campos                                            | Reglas                                                                                         |
| --------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `youtube` | `videoId: string`, `start: number`, `end: number` | `videoId` con 11 caracteres `[A-Za-z0-9_-]`; `0 ≤ start < end`                                 |
| `file`    | `src: string`, `start?: number`, `end?: number`   | `src` no vacío (ruta relativa a `media/` o URL http(s)); si hay `start` y `end`, `start < end` |

### Team

| Campo      | Tipo     | Reglas                                         |
| ---------- | -------- | ---------------------------------------------- |
| `id`       | string   | no vacío, único                                |
| `name`     | string   | no vacío, único                                |
| `color`    | string   | color hexadecimal `#rgb` o `#rrggbb`           |
| `members?` | string[] | nombres no vacíos; puede estar vacío o ausente |

### Settings

| Campo           | Tipo    | Defecto | Reglas         |
| --------------- | ------- | ------- | -------------- |
| `penalizeWrong` | boolean | `false` |                |
| `allowSteal`    | boolean | `false` |                |
| `timerDefault`  | number  | `30`    | entero > 0 (s) |

### Bank

| Campo           | Tipo       | Reglas                                                                                                                                        |
| --------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `schemaVersion` | `1`        | igual que Game                                                                                                                                |
| `id`            | string     | no vacío                                                                                                                                      |
| `title`         | string     | no vacío                                                                                                                                      |
| `description?`  | string     |                                                                                                                                               |
| `categories`    | Category[] | ≥ 1; las preguntas siguen las mismas reglas; `points` únicos dentro de cada categoría, pero sin exigir que coincidan con unas filas concretas |

## Estado de juego (dinámico)

### GameState

| Campo          | Tipo                     | Descripción                                                            |
| -------------- | ------------------------ | ---------------------------------------------------------------------- |
| `scores`       | `Record<teamId, number>` | empieza en 0; puede ser negativa                                       |
| `usedCells`    | `CellKey[]`              | claves `"categoryId:value"` en orden de cierre                         |
| `turnTeamId`   | string                   | equipo que elige casilla                                               |
| `memberCursor` | `Record<teamId, number>` | índice del próximo miembro para categorías individuales (empieza en 0) |
| `active`       | `ActiveCell \| null`     | casilla en juego                                                       |
| `finished`     | boolean                  | `true` cuando `usedCells.length === categorías × filas`                |
| `history`      | `HistoryEntry[]`         | `{ action, before: Omit<GameState,'history'> }`                        |

### ActiveCell

| Campo           | Tipo           | Descripción                                                             |
| --------------- | -------------- | ----------------------------------------------------------------------- |
| `categoryId`    | string         |                                                                         |
| `value`         | number         |                                                                         |
| `turnTeamId`    | string         | quién tenía el turno al seleccionarla (para avanzar el turno al cerrar) |
| `responderId`   | string         | equipo que responde ahora                                               |
| `member`        | string \| null | miembro designado (solo en categorías individuales con miembros)        |
| `attempted`     | string[]       | equipos que ya han respondido mal en esta casilla                       |
| `awaitingSteal` | boolean        | `true` tras un fallo con robo posible                                   |

### Action (unión discriminada por `type`)

`selectCell { categoryId, value }` · `markCorrect` · `markWrong` · `steal { teamId }` · `skip` · `passTurn` · `adjustScore { teamId, delta }` · `undo`

## Transiciones

```text
           selectCell                markCorrect / skip
 [Idle] ─────────────────▶ [Answering] ────────────────────────▶ cierre ─▶ [Idle | Finished]
                               │  ▲
                   markWrong   │  │ steal(teamId)
       (robo posible)          ▼  │
                          [AwaitingSteal] ──skip / sin candidatos──▶ cierre
       markWrong (sin robo posible) ───────────────────────────────▶ cierre
```

**Cierre de casilla** (es común a acierto, fallo final y salto):

1. Se añade la clave a `usedCells` y `active` pasa a `null`.
2. Si la categoría es individual, se avanza el `memberCursor` del equipo que respondió por última vez, y también el de cada equipo que respondió mal (en el momento de su fallo).
3. `turnTeamId` pasa al siguiente de `active.turnTeamId` en orden circular.
4. Si se han usado todas las casillas, `finished` pasa a `true`.

**Puntuación**:

- Acierto: `+value` al `responderId`.
- Fallo con `penalizeWrong`: `−value` al `responderId`.
- Ajuste: `+delta`.

**Acciones permitidas por estado**:

| Estado        | selectCell | markCorrect | markWrong | steal | skip | passTurn | adjustScore |        undo         |
| ------------- | :--------: | :---------: | :-------: | :---: | :--: | :------: | :---------: | :-----------------: |
| Idle          |     ✅     |     ❌      |    ❌     |  ❌   |  ❌  |    ✅    |     ✅      | ✅ si hay historial |
| Answering     |     ❌     |     ✅      |    ✅     |  ❌   |  ✅  |    ❌    |     ✅      |         ✅          |
| AwaitingSteal |     ❌     |     ❌      |    ❌     |  ✅   |  ✅  |    ❌    |     ✅      |         ✅          |
| Finished      |     ❌     |     ❌      |    ❌     |  ❌   |  ❌  |    ❌    |     ✅      |         ✅          |
