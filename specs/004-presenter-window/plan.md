# Implementation Plan: Ventana de presentador

**Branch**: `004-presenter-window` | **Date**: 2026-12-16 | **Spec**: [spec.md](./spec.md)

## Summary

Se añade `#/presentador`, una vista privada y mando a distancia de la partida que se juega en `#/jugar`. La pantalla de juego sigue siendo la única fuente de verdad (store de Zustand + dominio sin cambios) y publica instantáneas por un canal entre ventanas del mismo origen (`BroadcastChannel`, sin servidor). La ventana del presentador pinta esas instantáneas reutilizando los componentes de la 002 y envía **órdenes** que la pantalla de juego valida y aplica con `applyAction`. Para que el rebote tenga sentido, el estado «revelada» y el tiempo restante pasan del modal al store. Las órdenes llevan la revisión de la instantánea que el presentador veía, así que una orden obsoleta (doble pulsación, dos presentadores) se rechaza. Una segunda pantalla de juego queda en modo aviso hasta que se pulsa «Tomar el control».

Decisiones y alternativas en [research.md](./research.md); entidades en [data-model.md](./data-model.md); protocolo y UI en [contracts/](./contracts/); validación manual en [quickstart.md](./quickstart.md).

## Technical Context

**Language/Version**: TypeScript 5 (strict), React 19, Vite

**Primary Dependencies**: las existentes (Zustand, Zod, react-router `HashRouter`). Sin dependencias nuevas.

**Storage**: ninguno nuevo. El canal no guarda nada; `respardy:play:v2` y `respardy:drafts:v1` no cambian. «Revelada» y tiempo restante no se persisten (FR-020).

**Testing**: Vitest (jsdom para UI y para la lógica de sincronización con un canal en memoria), Testing Library por rol/texto, Playwright con dos páginas del mismo contexto (comparten origen y canal).

**Target Platform**: navegadores modernos en el mismo equipo; GitHub Pages (estático).

**Project Type**: web estática (SPA).

**Performance Goals**: reflejo entre ventanas < 1 s (SC-003); reconexión < 3 s (SC-004).

**Constraints**: sin servidor; `src/domain/` no se modifica; ninguna respuesta en el DOM de la pantalla de juego antes de revelar (FR-007).

**Scale/Scope**: 1 pantalla de juego + n ventanas de presentador; instantánea de unos pocos KB.

## Constitution Check

_GATE: pasa antes de la fase 0 y tras el diseño (v1.0.1)._

- **I. Spec primero (SDD)**: spec → plan → tareas → implementación en `specs/004-presenter-window`. ✔
- **II. Test primero (TDD)**: cada tarea de código va precedida de un test rojo. ✔
- **III. Dominio puro**: `src/domain/` no cambia. El protocolo y la lógica de sincronización viven en `src/sync/` (TypeScript sin React; el transporte está detrás de una interfaz para probarlo con un canal en memoria). ✔
- **IV. Datos declarativos y validados**: los mensajes del canal se validan con Zod al recibirlos; las órdenes se validan además por `applyAction`. ✔
- **V. Aula y fiesta**: UI en español, legible y operable con teclado; la respuesta solo se muestra con acción explícita de revelar. «Un único dispositivo» se cumple: las ventanas son del mismo equipo (el proyector es otro monitor). ✔
- **VI. Simplicidad**: sin dependencias ni almacenamiento nuevos; el canal nativo no es persistencia. No requiere enmienda. La única abstracción añadida (la interfaz `Transport`) se justifica por testabilidad. ✔

**Post-diseño**: sin violaciones; Complexity Tracking vacío.

## Project Structure

### Documentation (this feature)

```text
specs/004-presenter-window/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── sync-protocol.md
│   └── ui-contract.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── sync/                       # nuevo: protocolo entre ventanas (sin React)
│   ├── protocol.ts             # esquemas Zod de mensajes, tipos, constantes
│   ├── transport.ts            # interfaz Transport + BroadcastChannel + canal en memoria (tests)
│   ├── leader.ts               # controlador de la pantalla de juego (instantáneas, órdenes, liderazgo)
│   └── presenterLink.ts        # controlador de la ventana del presentador (estado de conexión, órdenes)
├── store/playStore.ts          # + revealed, timeLeft, rev; reveal(), setTimeLeft(); applyOrder
├── features/
│   ├── play/                   # QuestionModal recibe revealed/onReveal; Timer informa del tiempo;
│   │   ├── PlayPage.tsx        # usa useLeader(): modo aviso, botón «Abrir ventana del presentador»
│   │   └── PassivePlay.tsx     # aviso «ya abierta en otra ventana» + «Tomar el control»
│   └── presenter/              # nuevo: pantalla del presentador
│       ├── PresenterPage.tsx
│       ├── PresenterQuestion.tsx
│       ├── usePresenterLink.ts / useLeader.ts (hooks que montan los controladores)
│       └── presenter.css
├── App.tsx                     # ruta /presentador
e2e/presenter.spec.ts
```

**Structure Decision**: lógica de sincronización pura y testable en `src/sync/`, UI en `src/features/presenter/`, reutilizando `Scoreboard`, `Board`, `Controls`, `ScoreAdjust`, `Standings` y `QuestionBody` de `features/play`. `CLAUDE.md` se actualiza con `src/sync/` y `features/presenter/`.

## Complexity Tracking

Sin violaciones que justificar.
