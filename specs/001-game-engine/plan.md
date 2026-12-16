# Implementation Plan: Motor de partida (Game Engine)

**Branch**: `001-game-engine` | **Date**: 2026-12-16 | **Spec**: [spec.md](./spec.md)

## Summary

Implementar el dominio puro de Respardy en `src/domain/`. Tiene dos partes:

1. **Esquemas Zod versionados** (`schemaVersion: 1`) para partidas y bancos, con validación de reglas cruzadas (una pregunta por fila, opción correcta única, fragmentos coherentes…) y un formateador que convierte los problemas en mensajes en español con ubicación legible.
2. **Motor de juego** como función pura `applyAction(game, state, action) → Result`, más los selectores `getRanking`, `getStealCandidates`, etc. Deshacer se implementa con instantáneas del estado previo en el historial.

Todo se desarrolla con TDD en Vitest, sin React ni DOM.

## Technical Context

**Language/Version**: TypeScript 7 (strict), ESM

**Primary Dependencies**: Zod 4 (esquemas y validación). Sin más dependencias de runtime.

**Storage**: N/A (el dominio no persiste; los stores de las features 002 y 003 se encargarán de eso)

**Testing**: Vitest 4 (entorno node para `src/domain/**`), cobertura v8 con umbral ≥ 90 % en `src/domain/**`

**Target Platform**: Navegadores modernos (web estática en GitHub Pages) y Node 20+ (script `validate:banks`)

**Project Type**: Librería de dominio dentro de una SPA (single project)

**Performance Goals**: `applyAction` < 50 ms con el historial de una partida completa (en la práctica, microsegundos)

**Constraints**: Funciones puras y deterministas (sin `Date.now`, `Math.random` ni mutación de entradas); estado serializable a JSON

**Scale/Scope**: Hasta unas 8 categorías × 6 filas, 2 a 10 equipos y un historial de unos 200 pasos

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principio              | Cumplimiento                                                                                                                                                                      |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Spec primero        | ✅ La spec 001 está aprobada y validada con la checklist; el plan deriva de ella.                                                                                                 |
| II. Test primero (TDD) | ✅ `tasks.md` pondrá un test que falla por cada escenario de aceptación antes de su implementación. Solo tests unitarios (sin UI).                                                |
| III. Dominio puro      | ✅ Todo vive en `src/domain/`, sin imports de React, DOM ni `localStorage`. El umbral de cobertura del 90 % ya está en `vite.config.ts`.                                          |
| IV. Datos declarativos | ✅ Hay un único esquema Zod con `schemaVersion` y unión discriminada por `type`. Los bancos reutilizan los esquemas de categoría y pregunta. `validate:banks` lo usará en la 004. |
| V. Aula y fiesta       | ✅ No aplica a la UI. Los mensajes de error están en español y la respuesta y el secreto van en campos separados del enunciado público.                                           |
| VI. Simplicidad        | ✅ Solo se añade Zod, que ya estaba instalado. Deshacer con instantáneas en lugar de event sourcing (ver research).                                                               |

**Resultado**: sin violaciones. **Re-check post-diseño**: sin violaciones (el diseño de [data-model.md](./data-model.md) y los [contratos](./contracts/) mantiene el dominio puro y serializable).

## Project Structure

### Documentation (this feature)

```text
specs/001-game-engine/
├── plan.md              # Este archivo
├── research.md          # Decisiones técnicas (Phase 0)
├── data-model.md        # Entidades, reglas de validación y transiciones (Phase 1)
├── quickstart.md        # Cómo validar la feature (Phase 1)
├── contracts/
│   ├── domain-api.md    # API pública del módulo src/domain
│   └── game.example.json# Ejemplo de partida válida (schemaVersion 1)
├── checklists/requirements.md
└── tasks.md             # (lo genera /speckit-tasks)
```

### Source Code (repository root)

```text
src/domain/
├── index.ts                 # API pública (re-exporta lo del contrato)
├── result.ts                # Result<T, E> y helpers ok/err
├── schema/
│   ├── media.ts             # MediaSchema (youtube | file) + revealSteps
│   ├── question.ts          # QuestionSchema (unión discriminada por type)
│   ├── team.ts              # TeamSchema
│   ├── game.ts              # GameSchema + reglas cruzadas (filas, unicidad…)
│   ├── bank.ts              # BankSchema
│   ├── validate.ts          # validateGame / validateBank → Result<…, ValidationError[]>
│   └── messages.ts          # formateo de issues Zod → mensajes en español con ubicación
├── engine/
│   ├── types.ts             # GameState, ActiveCell, Action, Rejection, HistoryEntry
│   ├── initialState.ts      # createInitialState(game)
│   ├── applyAction.ts       # reducer puro, despacha a handlers
│   ├── handlers/            # selectCell, markCorrect, markWrong, steal, skip, passTurn, adjustScore, undo
│   ├── turn.ts              # nextTeam, avance de rotación de miembros
│   └── selectors.ts         # getRanking, isFinished, getStealCandidates, getResponder, cellKey
└── **/*.test.ts             # tests junto al código (Vitest)

src/domain/__fixtures__/     # constructores de partidas de prueba (buildGame, etc.)
```

**Structure Decision**: es un single project (SPA). El dominio vive en `src/domain/` con los tests junto al código, que es la convención ya configurada en `vite.config.ts` (`src/**/*.test.ts`). Los fixtures compartidos van en `src/domain/__fixtures__/` y se excluyen de la cobertura.

## Complexity Tracking

Sin violaciones que justificar.
