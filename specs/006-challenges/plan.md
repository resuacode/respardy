# Implementation Plan: Dinámicas de reto

**Branch**: `006-challenges` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

## Summary

Las preguntas `challenge` (imitación, dibujo, mímica) se juegan en la pantalla de juego (`#/jugar`, el líder de la 004) con un flujo de tres fases efímeras: `preparation` → `running` → `judging`. Esa **vista del reto** (`{phase, actor}`) vive en el store de juego **fuera de `rev`** (como `playback` de la 005), se publica en la instantánea y se muta solo con **órdenes de reto** (`{kind:'challenge', command}`: `start`, `finish`, `actor`) que el líder valida y aplica; los botones de la propia pantalla usan el mismo camino. Acierto, fallo, robo, revelar y saltar **reutilizan** las órdenes existentes; el store solo añade una **puerta**: en un reto, `markCorrect`/`markWrong` y «Revelar» exigen la fase `judging`.

El **secreto** no viaja en ningún mensaje nuevo: la pantalla de juego lo conoce (tiene la partida) pero solo lo pinta tras revelar; la ventana del presentador ya recibe la partida (004) y decide **localmente** mostrarlo u ocultarlo («Ver secreto»), sin enviar nada. El **temporizador** del reto es un `useCountdown` que solo cuenta mientras la fase es `running` y al llegar a 0 ordena `finish`; reutiliza `timeLeft`/`timeTotal` de la instantánea. La **pizarra** del dibujo es un `<svg>` con eventos de puntero (sin dependencias, sin canvas), con trazos en el estado local del componente: no se sincronizan ni se guardan. `src/domain/` no cambia: `getResponder` ya da quién actúa.

Decisiones en [research.md](./research.md); entidades en [data-model.md](./data-model.md); protocolo y UI en [contracts/](./contracts/); validación en [quickstart.md](./quickstart.md).

## Technical Context

**Language/Version**: TypeScript (strict), React 19, Vite

**Primary Dependencies**: las existentes. **Sin dependencias nuevas** (ni npm ni runtime): la pizarra usa SVG y Pointer Events del navegador.

**Storage**: ninguno nuevo. La fase, el actor elegido y los trazos no se persisten; `respardy:play:v2` y `respardy:drafts:v1` no cambian. Una recarga deja el reto en `preparation`.

**Testing**: Vitest (reglas puras de fase en `src/challenge/`; store con puerta; protocolo; componentes con Testing Library por rol o texto accesible, incluidos privacidad del secreto y pizarra), Playwright con un reto completo de cada tipo relevante (sin internet).

**Target Platform**: navegadores modernos en el mismo equipo; GitHub Pages.

**Project Type**: web estática (SPA).

**Performance Goals**: orden → reflejo < 1 s (SC-003); trazo < 100 ms (SC-005).

**Constraints**: `src/domain/` no cambia; el secreto nunca en el DOM de `#/jugar` antes de revelar; nada escrito en `localStorage`; las órdenes de reto no suben `rev`.

**Scale/Scope**: 1 reto activo; instantánea + ~40 bytes; una pizarra con decenas de trazos.

## Constitution Check

_GATE: pasa antes de la fase 0 y tras el diseño (v1.0.1)._

- **I. Spec primero**: spec → plan → tareas → implementación en `specs/006-challenges`. ✔
- **II. Test primero**: cada tarea de código tiene antes su test rojo (en `tasks.md`); el e2e se escribe antes de cerrar la UI y se avisa si no se vio en rojo. ✔
- **III. Dominio puro**: `src/domain/` no cambia. Quién actúa lo da `getResponder` (miembro del turno en individuales, ya aplicado por el motor). Las reglas de fase del reto (qué orden es válida en qué fase) son reglas de _presentación_ efímera, no de puntuación ni de turnos, y van como TypeScript puro en `src/challenge/` con su suite, igual que `src/media/` en la 005. ✔
- **IV. Datos validados**: el esquema de pregunta no cambia (`kind` y `secret` ya existen); los mensajes nuevos del canal se validan con Zod. ✔
- **V. Aula y fiesta**: el secreto solo aparece con una acción explícita («Ver secreto» en la ventana privada, «Revelar respuesta» en la proyectada); botones grandes, foco visible, teclado, estado en texto. ✔
- **VI. Simplicidad**: sin dependencias ni almacenamiento nuevos. Abstracciones añadidas: (a) `src/challenge/` (esquema de la vista y transiciones puras), (b) un componente compartido de controles del reto (como `MediaControls`), (c) la pizarra SVG. Ver Complexity Tracking. ✔

**Re-evaluación tras el diseño**: sin cambios; no hace falta enmendar la constitución.

## Project Structure

### Documentation (this feature)

```text
specs/006-challenges/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── sync-protocol-delta.md   # cambios al protocolo de la 004/005
│   └── ui.md                    # fases, controles, textos y nombres accesibles
├── checklists/requirements.md
└── tasks.md                     # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── challenge/                    # NUEVO: reglas del reto sin React
│   ├── challenge.ts              # ChallengeView (Zod), comandos, transiciones y mensajes
│   └── challenge.test.ts
├── sync/
│   ├── protocol.ts               # + orden `challenge`, + `challenge` en Snapshot
│   ├── leader.ts                 # publica también al cambiar `challenge`
│   └── presenterLink.ts          # guarda `challenge` de la instantánea y envía órdenes
├── store/playStore.ts            # + challenge, challengeCommand, puerta de acierto/fallo/revelar
├── features/
│   ├── challenge/                # NUEVO: UI del reto
│   │   ├── ChallengeStage.tsx    # parte proyectada: tipo, regla, actor, fase, temporizador, pizarra, secreto al revelar
│   │   ├── ChallengeControls.tsx # Empezar / Terminar ya / quién actúa (juego y presentador)
│   │   ├── ChallengeTimer.tsx    # cuenta atrás que solo corre en `running`
│   │   ├── Whiteboard.tsx        # pizarra SVG con eventos de puntero
│   │   ├── strokes.ts            # funciones puras de trazos (añadir, deshacer, borrar)
│   │   └── challenge.css
│   ├── play/QuestionBody.tsx     # desaparece el marcador «Reto disponible próximamente»
│   ├── play/QuestionModal.tsx    # reto: ChallengeStage + puerta de Acierto/Fallo/Revelar
│   └── presenter/PresenterQuestion.tsx  # fase, controles, «Ver secreto» local
e2e/challenge.spec.ts
```

**Structure Decision**: web estática existente; reglas puras en `src/challenge/`, UI en `src/features/challenge/`, sincronización reutilizando `src/sync/`. Se actualiza `CLAUDE.md` con las carpetas nuevas y se corrigen los contratos de la 002, 004 y 005.

## Complexity Tracking

| Elemento añadido                                   | Por qué hace falta                                                                    | Alternativa más simple descartada                                                                                      |
| -------------------------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `src/challenge/` (esquema y transiciones puras)    | Las mismas reglas las aplican la pantalla y el líder; deben probarse sin React ni red | Condicionales sueltos en componentes y store: duplican las reglas de fase y no se pueden probar de forma aislada       |
| `challenge` fuera de `rev` con orden `challenge`   | Cambiar de fase no debe invalidar el «Acierto» que el presentador ya iba a pulsar     | Subir `rev` en cada fase: rechazos espurios («La partida ha cambiado») al terminar el tiempo                           |
| Pizarra SVG con estado local                       | El público ve el proyector, no el papel; el dibujo es el contenido del reto           | Solo papel físico: el equipo no ve el dibujo en la proyección. Canvas: ver research (peor para probar y redimensionar) |
| Puerta de fase en el store (Acierto/Fallo/Revelar) | Evita juzgar o revelar sin haber actuado, también con órdenes remotas y con teclado   | Solo ocultar botones en la UI: una orden remota o un atajo la saltarían                                                |
