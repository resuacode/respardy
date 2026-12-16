# Implementation Plan: Pantalla de juego (tablero y partida)

**Branch**: `002-board-play` | **Date**: 2026-12-16 | **Spec**: [spec.md](./spec.md)

## Summary

Primera pantalla jugable de Respardy: ruta `/jugar` con tablero, marcador, modal de pregunta con temporizador, controles permanentes (deshacer, pasar turno, ajuste de puntos) y clasificación final. Un store de Zustand guarda `{ game, state }` y delega todas las reglas en la API pública de `src/domain` (`applyAction`, `getResponder`, `getStealCandidates`, `getRanking`, `canUndo`, `isCellUsed`, `getQuestion`). La partida sale de un JSON de ejemplo validado con `validateGame`, y el estado en curso se persiste en `localStorage` (envoltorio versionado, descartado si no corresponde a la partida). Multimedia y retos se renderizan con un marcador de posición (005 y 006).

## Technical Context

**Language/Version**: TypeScript 7 (strict), React 19, ESM

**Primary Dependencies**: las ya instaladas: React, React Router (`HashRouter`), Zustand, Zod (solo vía dominio). Sin dependencias nuevas.

**Storage**: `localStorage`, clave `respardy:play:v1`, con `{ version, gameId, state }`. Acceso aislado en `src/store/persistence.ts`, nunca en el dominio.

**Testing**: Vitest (proyecto `ui`, jsdom) + Testing Library + user-event, consultas por rol o texto; temporizador con fake timers. Playwright para el e2e. Los tests del dominio no cambian.

**Target Platform**: navegadores modernos en GitHub Pages (`base: '/respardy/'`, `HashRouter`), proyector 1920×1080 y pantalla completa.

**Project Type**: SPA web (proyecto único).

**Performance Goals**: respuesta a una acción percibida como instantánea (<100 ms); el temporizador actualiza una vez por segundo.

**Constraints**: sin reglas de juego en la UI; respuestas y secretos ocultos hasta "Revelar"; nada esencial solo por color; operable con teclado; tablero sin scroll hasta 8×8 y 8 equipos a 1920×1080.

**Scale/Scope**: una pantalla de juego con ~8 componentes, un store y un módulo de persistencia.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principio              | Cumplimiento                                                                                                                                                                                                                                   |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Spec primero        | ✅ Spec 002 validada con su checklist; el plan deriva de ella.                                                                                                                                                                                 |
| II. Test primero (TDD) | ✅ `tasks.md` pone tests de componentes, de store y el e2e antes de cada implementación.                                                                                                                                                       |
| III. Dominio puro      | ✅ No se toca `src/domain/`. La UI y el store solo orquestan; `localStorage` queda en `src/store/`.                                                                                                                                            |
| IV. Datos declarativos | ✅ La partida de ejemplo es JSON validado con `validateGame` antes de jugar.                                                                                                                                                                   |
| V. Aula y fiesta       | ✅ Español, tipografía grande, alto contraste, teclado y foco, turno con marca textual; respuesta solo tras "Revelar".                                                                                                                         |
| VI. Simplicidad        | ⚠️ Excepción justificada: la constitución limita el `localStorage` a borradores; aquí se guarda también el estado en curso, petición expresa de la feature (recargar sin perder la partida). Ver Complexity Tracking. Sin dependencias nuevas. |

**Resultado**: una excepción documentada. **Re-check post-diseño**: igual; el diseño mantiene la persistencia fuera del dominio y sin cuentas ni backend.

## Project Structure

### Documentation (this feature)

```text
specs/002-board-play/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── ui-contract.md   # Store, persistencia y componentes (props y roles accesibles)
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── store/
│   ├── playStore.ts          # Zustand: game, state, error, dispatch(action), reset()
│   ├── persistence.ts        # load/save/clear en localStorage (versionado)
│   └── *.test.ts
├── features/play/
│   ├── PlayPage.tsx          # carga (validateGame), errores, composición
│   ├── exampleGame.json      # partida de ejemplo (copia de la fixture de 001)
│   ├── Board.tsx             # tablero (categorías × filas)
│   ├── Scoreboard.tsx        # marcador y turno
│   ├── QuestionModal.tsx     # pregunta, temporizador, acciones, robo
│   ├── QuestionBody.tsx      # enunciado/opciones/marcador de posición por tipo
│   ├── Timer.tsx / useCountdown.ts
│   ├── Controls.tsx          # deshacer, pasar turno
│   ├── ScoreAdjust.tsx       # ajuste manual
│   ├── Standings.tsx         # clasificación final
│   ├── play.css
│   └── *.test.tsx
├── App.tsx                   # ruta /jugar (y enlace desde la portada)
e2e/play.spec.ts              # juega una casilla y comprueba el marcador
```

**Structure Decision**: proyecto único; la feature vive en `src/features/play/` y el estado en `src/store/`, como fija CLAUDE.md. El dominio no se modifica.

## Complexity Tracking

| Violation                                                           | Why Needed                                                    | Simpler Alternative Rejected Because                                                                                                                                                                 |
| ------------------------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `localStorage` para el estado en curso (VI permite solo borradores) | El presentador no debe perder la partida al recargar (SC-002) | No guardar: se pierde la partida con un F5 accidental delante del público. Se acota a una clave, sin cuentas ni resultados históricos, y se propone enmendar la constitución (PATCH) para aclararlo. |
