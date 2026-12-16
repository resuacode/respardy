# Implementation Plan: Editor de partidas

**Branch**: `003-game-editor` | **Date**: 2026-12-16 | **Spec**: [spec.md](./spec.md)

## Summary

Editor para que el presentador cree, edite, duplique, borre, exporte e importe partidas y las lance en `#/jugar`. Las partidas se editan como borradores (objetos con forma de `Game`, a veces inválidos) guardados en `localStorage` bajo su propia clave versionada; la validez sale únicamente de `validateGame`, y cada `ValidationError.path` se traduce en un ancla de campo donde se muestra el error en español. Para que «Jugar» sustituya al ejemplo, la partida en curso de la 002 pasa a guardarse con una instantánea de la partida (`respardy:play:v2`), con confirmación al sustituir una partida en curso distinta. El dominio no se modifica y no hay dependencias nuevas. Decisiones en [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 7 (strict), React 19, ESM

**Primary Dependencies**: las ya instaladas (React, React Router `HashRouter`, Zustand, Zod vía dominio). Sin dependencias nuevas.

**Storage**: `localStorage`: `respardy:drafts:v1` (borradores), `respardy:play:v2` (partida en curso con instantánea). Acceso aislado en `src/store/`.

**Testing**: Vitest (proyecto `ui`, jsdom) + Testing Library + user-event por rol o texto; Playwright para el e2e. Los tests del dominio no cambian.

**Target Platform**: navegadores modernos en GitHub Pages (`base: '/respardy/'`, `HashRouter`); portátil del presentador, legible también en proyector.

**Project Type**: SPA web (proyecto único).

**Performance Goals**: validar y guardar en cada pulsación sin retardo perceptible (<50 ms) con partidas de hasta 8×8 casillas.

**Constraints**: ninguna regla de validez fuera del dominio; errores junto al campo y no solo por color; operable con teclado; import ≤ 2 MiB; el guardado nunca bloquea la edición si falla.

**Scale/Scope**: 2 pantallas (lista y formulario), ~15 componentes, 2 stores/módulos de persistencia, 1 módulo de operaciones puras.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principio              | Cumplimiento                                                                                                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Spec primero        | ✅ Spec 003 con checklist validada; el plan deriva de ella.                                                                                                               |
| II. Test primero (TDD) | ✅ `tasks.md` pone cada test (operaciones, almacenamiento, stores, componentes, e2e) antes de su implementación.                                                          |
| III. Dominio puro      | ✅ `src/domain/` no cambia (R8). Las operaciones de edición son puras pero viven en `src/features/editor`; `localStorage` solo en `src/store/`.                           |
| IV. Datos declarativos | ✅ Import y «Jugar» pasan por `validateGame`; el tipo de pregunta sigue siendo la unión discriminada del esquema y el editor cubre sus seis tipos (exigido por el principio). |
| V. Aula y fiesta       | ✅ Español, foco visible, teclado, errores con texto (no solo color), diálogos con foco atrapado. Los secretos de reto se editan en un campo, nunca se muestran en la lista. |
| VI. Simplicidad        | ⚠️ Excepción → **enmienda PATCH 1.0.1** propuesta (R6). Sin dependencias, sin backend, sin cuentas.                                                                       |

**Resultado**: pasa, con la enmienda PATCH del principio VI aplicada en la tarea de cierre mediante `/speckit-constitution`. **Re-check post-diseño**: igual; el diseño añade persistencia solo de borradores y de la partida en curso.

### Enmienda propuesta (principio VI, PATCH 1.0.0 → 1.0.1)

> **VI. Simplicidad (YAGNI)** — Es una web estática sin backend, sin cuentas y sin persistencia de resultados. Solo se guardan en local (`localStorage`) los borradores de partidas y la partida en curso (con su propia copia de la partida), con exportación e importación en JSON.

## Project Structure

### Documentation (this feature)

```text
specs/003-game-editor/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── ui-contract.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── domain/                      # sin cambios
├── store/
│   ├── draftPersistence.ts      # NUEVO: carga/guarda respardy:drafts:v1 (+ backup)
│   ├── draftStore.ts            # NUEVO: lista, crear, duplicar, borrar, importar
│   ├── persistence.ts           # CAMBIA: respardy:play:v2 con instantánea; migra v1
│   └── playStore.ts             # CAMBIA: start(game), resume(); init() = resume()
├── features/
│   ├── editor/                  # NUEVO
│   │   ├── draftOps.ts          # operaciones puras de edición
│   │   ├── errorAnchors.ts      # fieldId, anchorFor, groupErrors
│   │   ├── exportImport.ts      # serializar, nombre de archivo, leer texto → resultado
│   │   ├── sampleGame.json      # el ejemplo de la 002 (movido)
│   │   ├── EditorListPage.tsx   # /editor
│   │   ├── EditorPage.tsx       # /editor/:id
│   │   ├── ErrorSummary.tsx, Field.tsx
│   │   ├── TeamsEditor.tsx, SettingsEditor.tsx, RowsEditor.tsx
│   │   ├── CategoryEditor.tsx, QuestionEditor.tsx, OptionsEditor.tsx, MediaFields.tsx
│   │   ├── ConfirmDialog.tsx
│   │   └── editor.css
│   ├── play/                    # PlayPage: sin prop → resume(); estado vacío con enlace al editor
│   └── home/                    # enlace «Editor de partidas»
├── App.tsx                      # rutas /editor y /editor/:id
e2e/editor.spec.ts               # NUEVO: crear mínima, jugar una casilla, marcador
```

**Structure Decision**: SPA de proyecto único, con la pantalla nueva en `src/features/editor/` y estado en `src/store/`, según la estructura del proyecto (CLAUDE.md). Las operaciones puras del editor no entran en `src/domain/` porque no son reglas del juego.

## Complexity Tracking

| Violación                                                                  | Why Needed                                                                                                   | Simpler Alternative Rejected Because                                                                  |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Cambiar el formato de la partida en curso (v1 → v2 con instantánea)        | Sin la partida no se puede reanudar tras recargar una partida propia, y editar el borrador rompería el estado | Guardar solo un puntero al borrador: la edición o el borrado corrompe la partida en curso             |
| `localStorage` para la partida en curso (excepción heredada de la 002)     | Recargar sin perder la partida                                                                               | Convertida en regla con la enmienda PATCH 1.0.1                                                        |
