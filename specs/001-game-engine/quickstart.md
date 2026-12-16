# Quickstart: validar el motor de partida (001)

## Requisitos

- Node ≥ 20.19 y dependencias instaladas (`npm install`).
- Estar en la rama `001-game-engine`.

## Desarrollo TDD

```bash
npm run test:watch -- src/domain   # ciclo rojo → verde → refactor
```

Cada escenario de aceptación de [spec.md](./spec.md) tiene su test en `src/domain/**/*.test.ts`. El nombre del test cita el escenario, por ejemplo `US1-3: acierto suma puntos, cierra la casilla y pasa el turno`.

## Validación de la feature

| Paso | Comando                                  | Resultado esperado                                                                     |
| ---- | ---------------------------------------- | -------------------------------------------------------------------------------------- |
| 1    | `npm test`                               | Todos los tests pasan (US1–US6 y los casos límite).                                    |
| 2    | `npm run coverage`                       | Cobertura de `src/domain/**` ≥ 90 % en líneas, ramas, funciones y sentencias (SC-002). |
| 3    | `npm run typecheck && npm run lint`      | Sin errores.                                                                           |
| 4    | `npx vitest run src/domain -t "SC-003"`  | La simulación completa 6×5 con 4 equipos coincide con la puntuación calculada a mano.  |
| 5    | `npx vitest run src/domain -t "SC-004"`  | 100 acciones seguidas de 100 `undo` devuelven el estado inicial exacto.                |
| 6    | `npx vitest run src/domain -t "example"` | [contracts/game.example.json](./contracts/game.example.json) se valida sin errores.    |

## Comprobación manual rápida (opcional)

En un test temporal o en la consola de `npx tsx`:

1. Validar `contracts/game.example.json` con `validateGame`: se obtiene `ok: true`.
2. Borrar la pregunta de 200 de «Retos» y volver a validar: aparece un error con la ubicación «Categoría 3 «Retos»» que indica que falta la pregunta de 200.
3. `createInitialState` → `selectCell(cultura, 100)` → `markCorrect`: Equipo Rojo tiene 100 y el turno es de Equipo Azul.

Ver la API en [contracts/domain-api.md](./contracts/domain-api.md) y las reglas en [data-model.md](./data-model.md).
