# Contrato: cambios al protocolo entre ventanas (sobre la 004 y la 005)

Mismo canal `respardy:sync:v1` (sin cambio de versión: se añaden un campo y un tipo de orden; todas las ventanas son del mismo despliegue). Actualiza `specs/004-presenter-window/contracts/sync-protocol.md` y `specs/005-media-playback/contracts/sync-protocol-delta.md`.

## `snapshot`

Campo nuevo `challenge: ChallengeView | null` (ver [data-model](../data-model.md)); `null` si la casilla abierta no es un reto. Si falta en un mensaje, se interpreta como `null`. El líder publica también cuando solo cambia `challenge` (sin subir `rev`).

```json
{ "challenge": { "phase": "running", "actor": "Ana" } }
```

## `order`

`order.kind` admite `'challenge'`:

```json
{ "kind": "challenge", "command": "start" }
{ "kind": "challenge", "command": "finish" }
{ "kind": "challenge", "command": "actor", "actor": "Ana" }
{ "kind": "challenge", "command": "actor", "actor": null }
```

## Reglas añadidas

1. La orden `challenge` se valida con la regla 2 de la 004 (`baseRev === rev`) y, además, con las transiciones de [data-model](../data-model.md): el líder responde con `reject` y mensaje en español si no hay reto abierto («La pregunta abierta no es un reto.»), `finish` en preparación, o `actor` fuera de preparación, de un no miembro o en una categoría individual.
2. `start` en `running`/`judging` y `finish` en `judging` se aceptan sin cambios (idempotentes).
3. `challenge` no cambia `rev`. Las órdenes `challenge` aplicadas no suben `rev`.
4. `markCorrect`, `markWrong` y `reveal` en un reto solo se aceptan en `judging`; en otro caso el líder responde con `reject` y «El reto aún no ha terminado: espera al fin del tiempo o pulsa «Terminar ya».».
5. **El canal no lleva nada nuevo sobre el secreto**: ni «visible» ni «oculto». Mostrar u ocultar el secreto es local a la ventana del presentador. La pizarra tampoco se envía.
6. El tiempo del reto usa los campos `timeLeft`/`timeTotal` ya existentes; en preparación, `timeLeft === timeTotal`.
