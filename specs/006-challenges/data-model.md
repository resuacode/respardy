# Modelo de datos: dinámicas de reto

Todo es **efímero**: no hay almacenamiento nuevo y el esquema de la partida (`ChallengeQuestionSchema`) no cambia.

## ChallengeView (`src/challenge/challenge.ts`)

Estado del reto de la pregunta abierta. Esquema Zod que valida las instantáneas recibidas.

| Campo   | Tipo                                      | Descripción                                                                 |
| ------- | ----------------------------------------- | --------------------------------------------------------------------------- |
| `phase` | `'preparation' \| 'running' \| 'judging'` | Fase actual                                                                 |
| `actor` | `string \| null`                          | Miembro elegido para actuar (solo categorías colectivas); `null` si ninguno |

`INITIAL_CHALLENGE = { phase: 'preparation', actor: null }`.

### Transiciones (`applyChallengeCommand(view, command, ctx)`, pura)

`ctx = { individual: boolean, members: string[] }` (miembros del equipo que responde).

| Comando                 | Desde                    | Resultado                                                                                 |
| ----------------------- | ------------------------ | ----------------------------------------------------------------------------------------- |
| `start`                 | `preparation`            | `running`                                                                                 |
| `start`                 | `running`, `judging`     | sin cambios (no-op correcto)                                                              |
| `finish`                | `running`                | `judging`                                                                                 |
| `finish`                | `judging`                | sin cambios (no-op correcto)                                                              |
| `finish`                | `preparation`            | rechazo: «El reto aún no ha empezado.»                                                    |
| `actor` (nombre o null) | `preparation`            | `actor` = nombre si está en `members`; si no, rechazo «Ese miembro no está en el equipo.» |
| `actor`                 | `running`, `judging`     | rechazo: «Ya no se puede cambiar quién actúa.»                                            |
| `actor`                 | cualquiera, `individual` | rechazo: «En categorías individuales actúa el miembro del turno.»                         |

Devuelve `{ ok: true, view } | { ok: false, message }`.

### Quién actúa (derivado, no almacenado)

`actorOf(responder, view) = responder.member ?? view.actor ?? null`; el equipo es `responder.teamId` (de `getResponder`). Durante `awaitingSteal` `getResponder` devuelve `null`: la pantalla muestra «Roba: …» con los datos de la 002 y no hay actor.

## Estado en `usePlayStore`

| Campo              | Sube `rev` | Se publica | Se reinicia                                                  |
| ------------------ | ---------- | ---------- | ------------------------------------------------------------ |
| `challenge`        | No         | Sí         | En `fresh()` y cuando cambia la casilla abierta (`dispatch`) |
| `challengeCommand` | —          | —          | Acción del store: aplica `applyChallengeCommand` y `set`     |

Reglas de la puerta (store): `markCorrect`/`markWrong` y `reveal` exigen `challenge.phase === 'judging'` si la pregunta abierta es un reto (mensaje: «El reto aún no ha terminado: espera al fin del tiempo o pulsa «Terminar ya».»).

## Snapshot (`src/sync/protocol.ts`)

Campo nuevo `challenge: ChallengeView | null` (`null` si no hay reto abierto; si falta en un mensaje, se interpreta como `null`).

## Trazos (`src/features/challenge/strokes.ts`)

Solo en el estado del componente `Whiteboard`; no en el store, no en el canal.

- `Point = { x: number, y: number }` en coordenadas del `viewBox` (1000 × 600).
- `Stroke = Point[]`; `Strokes = Stroke[]`.
- `startStroke(strokes, p)`, `extendStroke(strokes, p)`, `undoStroke(strokes)`, `clearStrokes()`: funciones puras e inmutables.
- `toViewBox(clientX, clientY, rect)` convierte coordenadas de pantalla al `viewBox` (protege contra `rect` de tamaño 0).

## Estado local de la ventana del presentador

`secretVisible: boolean` (`useState` dentro de la sección de la pregunta, reiniciado por su `key`). No se envía ni se guarda.
