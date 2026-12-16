# Data Model: Ventana de presentador

No se guarda nada nuevo en disco (FR-020). Todo es estado en memoria o mensajes del canal.

## Estado de juego ampliado (`usePlayStore`)

| Campo                                            | Tipo             | Notas                                                                                                                                                 |
| ------------------------------------------------ | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `game`, `state`, `loadErrors`, `notice`, `error` | (002)            | sin cambios                                                                                                                                           |
| `revealed`                                       | `boolean`        | `true` si la respuesta se muestra al público. Se reinicia a `false` en cualquier acción aplicada, `init`, `start`, `resume` y `newGame`. No persiste. |
| `timeLeft`                                       | `number \| null` | segundos restantes de la pregunta abierta, volcados por `Timer`; `null` sin pregunta.                                                                 |
| `timeTotal`                                      | `number \| null` | segundos totales de la pregunta abierta.                                                                                                              |
| `rev`                                            | `number`         | contador monótono; +1 con cada cambio de `game`, `state` o `revealed`.                                                                                |

Acciones nuevas: `reveal()`, `setTimeLeft(left, total)`, `applyOrder(order, baseRev): OrderResult`.

## Mensajes (esquemas Zod en `src/sync/protocol.ts`)

Ver [contracts/sync-protocol.md](./contracts/sync-protocol.md).

- `Snapshot`: `{ rev, game: Game | null, state: GameState | null, revealed, timeLeft, timeTotal, playback (005), leaderId }`.
- `Order`: unión discriminada: `{ kind: 'action', action: Action } | { kind: 'reveal' } | { kind: 'newGame' } | { kind: 'media', command, fromStep? }` (esta última, desde la 005).
- `OrderMessage`: `{ t: 'order', orderId, baseRev, order }`.
- Respuesta: `{ t: 'reject', orderId, message }` (el éxito se comunica con la nueva instantánea).

## Estado de la conexión del presentador

`'connecting' | 'connected' | 'disconnected' | 'unsupported'` + último `Snapshot` + `error: string | null`.

## Estado de la pantalla de juego

`role: 'checking' | 'leader' | 'passive'`.

## Transiciones

- Líder: `checking → leader` (sin respuesta a `whois`) o `→ passive` (respuesta `leader`); `passive → leader` (`takeover` propio); `leader → passive` (`takeover` ajeno).
- Presentador: `connecting → connected` (primera instantánea) · `connected → disconnected` (5 s sin mensajes o `bye`) · `disconnected → connected` (nueva instantánea).
