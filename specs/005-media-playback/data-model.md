# Data Model: Reproducción multimedia

No hay entidades persistentes nuevas ni cambios en `src/domain/`.

## `PlaybackView` (efímero; en el store y en la instantánea)

| Campo     | Tipo                                                  | Notas                                                      |
| --------- | ----------------------------------------------------- | ---------------------------------------------------------- |
| `status`  | `'idle' \| 'playing' \| 'paused' \| 'ended' \| 'error'` | `idle` = nada reproducido aún                              |
| `step`    | entero ≥ 0                                            | pista actual (0 = primera); siempre 0 sin `revealSteps`    |
| `blocked` | booleano                                              | el navegador impidió reproducir sin gesto                  |
| `error`   | `string \| null`                                      | mensaje en español si `status === 'error'`                 |

Transiciones (las decide el reproductor y las comunica con `reportPlayback`; el store solo las guarda):

```
idle ──play──▶ playing ──fin del límite──▶ ended ──play/replay──▶ playing
playing ──pause──▶ paused ──play──▶ playing
cualquier estado ──fallo──▶ error ──retry──▶ idle
playing|ended ──nextStep──▶ playing (continúa)     idle|paused ──nextStep──▶ (mismo estado, límite mayor)
play sin gesto ──▶ paused + blocked
cambio de casilla activa / init / start / resume / newGame ──▶ idle, step 0, blocked false, error null
```

## `PlaybackRequest` (solo en la pantalla de juego; no se publica)

`{ id: number, kind: 'play' | 'pause' | 'replay' | 'retry' | 'next' }`. El reproductor ejecuta cada `id` una vez.

## `MediaCommand` (orden del presentador o de los botones de la pantalla)

`'play' | 'pause' | 'replay' | 'nextStep' | 'retry'`; `nextStep` lleva `fromStep`.

## `Clip` (calculado, puro)

`{ start: number, limit: number | null }` para una pregunta y una pista: `start = media.start ?? 0`; `limit = revealSteps?.[step] ?? media.end ?? null`; `stepCount = revealSteps?.length ?? 0`.

## Reglas de validación

- `mediaCommand` rechaza (con mensaje en español) si no hay pregunta abierta de audio, vídeo o imagen, si `nextStep` ya está en la última pista o si `fromStep` no es la pista actual.
- `playback` solo se publica en `Snapshot`; el presentador nunca lo escribe.
