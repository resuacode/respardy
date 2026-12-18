# Contrato: cambios al protocolo entre ventanas (sobre la 004)

Mismo canal `respardy:sync:v1` (sin cambio de versión: se añaden un campo y un tipo de orden; todas las ventanas son del mismo despliegue). Actualiza `specs/004-presenter-window/contracts/sync-protocol.md`.

## `snapshot`

Campo nuevo `playback: PlaybackView | null` (ver [data-model](../data-model.md)); `null` si no hay pregunta abierta. Si falta en un mensaje, se interpreta como `null`. El líder publica también cuando solo cambia `playback` (sin subir `rev`).

## `order`

`order.kind` admite `'media'`:

```json
{ "kind": "media", "command": "play" | "pause" | "replay" | "retry" }
{ "kind": "media", "command": "nextStep", "fromStep": 0 }
```

## Reglas añadidas

1. La orden `media` se valida con la regla 2 de la 004 (`baseRev === rev`), y además el líder la rechaza con `reject` y mensaje en español si: no hay pregunta multimedia abierta («La pregunta abierta no tiene contenido multimedia.»), es `nextStep` en la última pista («Ya estás en la última pista.») o `fromStep` no coincide («La pista ya ha cambiado; revisa el estado e inténtalo de nuevo.»).
2. `playback` no cambia `rev`. Las órdenes `media` aplicadas no suben `rev`.
3. El presentador nunca recibe ni envía datos del medio (URL, `videoId`): solo estado y órdenes.
4. Una orden que el navegador de la pantalla bloquea no genera `reject`: se refleja como `playback.blocked = true` en la siguiente instantánea.

> **Ampliado por la 006** ([sync-protocol-delta.md](../../006-challenges/contracts/sync-protocol-delta.md)): el mismo patrón (estado efímero fuera de `rev`, publicado en la instantánea, órdenes que valida el líder) se reutiliza para el reto con el campo `challenge` y la orden `{ kind: 'challenge' }`. No cambia nada de `playback` ni de la orden `media`.
