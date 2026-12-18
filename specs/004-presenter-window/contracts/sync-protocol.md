# Contrato: protocolo entre ventanas

Canal `respardy:sync:v1`. Todo mensaje es JSON con `t` (tipo); los que no validan contra el esquema Zod se descartan en silencio. Cada ventana genera un `id` aleatorio al montarse.

| `t`        | Emisor → receptor               | Contenido                     | Efecto                                                                                               |
| ---------- | ------------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------- |
| `whois`    | pantalla de juego nueva → todos | `{ id }`                      | el líder responde `leader`                                                                           |
| `leader`   | líder → todos                   | `{ id }`                      | la pantalla que preguntaba pasa a pasiva                                                             |
| `takeover` | pantalla de juego → todos       | `{ id }`                      | el líder anterior pasa a pasivo y emite `bye`                                                        |
| `hello`    | presentador → todos             | `{ id }`                      | el líder responde con `snapshot`                                                                     |
| `snapshot` | líder → todos                   | `Snapshot`                    | el presentador sustituye su vista; sirve de `heartbeat` (cada 2 s y en cada cambio)                  |
| `bye`      | líder → todos                   | `{ id }`                      | el presentador pasa a «Desconectado»                                                                 |
| `order`    | presentador → todos             | `{ orderId, baseRev, order }` | el líder la valida y aplica (desde la 005 admite `kind: 'media'` y desde la 006 `kind: 'challenge'`) |
| `reject`   | líder → todos                   | `{ orderId, message }`        | el presentador que la envió muestra `message`                                                        |

## Reglas

1. Solo el líder emite `snapshot`, `leader`, `bye` y `reject`, y solo acepta `order` mientras es líder.
2. Una `order` se aplica solo si `baseRev === rev` actual; si no, `reject` con «La partida ha cambiado; revisa el estado e inténtalo de nuevo.».
3. `order.kind === 'action'` se aplica con `applyAction`; si el dominio la rechaza, `reject` con su mensaje en español.
4. `reveal` es idempotente. `newGame` solo se acepta con la partida terminada.
5. La pantalla de juego no procesa `snapshot` ni `order` de otros; solo escucha `whois`, `leader`, `takeover`.
6. `Snapshot.game`/`state` son `null` si no hay partida (el presentador muestra el aviso de FR-013).
7. Timeouts: `whois` 300 ms; `heartbeat` 2 s; desconexión a 5 s.

> **Actualizado por la 005** ([sync-protocol-delta.md](../../005-media-playback/contracts/sync-protocol-delta.md)): `Snapshot` incluye `playback` (estado de reproducción, no sube `rev`) y `order` admite `{ kind: 'media', command, fromStep? }`.
>
> **Actualizado por la 006** ([sync-protocol-delta.md](../../006-challenges/contracts/sync-protocol-delta.md)): `Snapshot` incluye `challenge` (fase y actor del reto abierto, `null` si no es un reto; no sube `rev`) y `order` admite `{ kind: 'challenge', command: 'start' | 'finish' | 'actor', actor? }`. En un reto, `markCorrect`, `markWrong` y `reveal` solo se aceptan en la fase `judging`. El secreto no viaja en ningún mensaje nuevo.
