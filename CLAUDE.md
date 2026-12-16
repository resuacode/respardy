# Respardy

Web estática (React + TS + Vite) para partidas de preguntas estilo concurso. Se despliega en GitHub Pages en https://resuacode.es/respardy/ (`base: '/respardy/'`, `HashRouter`).

## Reglas

- Sigue la constitución: `.specify/memory/constitution.md` (SDD con Spec Kit y TDD estricto).
- Toda feature pasa por `/speckit-specify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`, en la carpeta `specs/NNN-*`.
- TDD: escribe primero el test que falla, compruébalo con `npm test` y después implementa.
- El dominio (`src/domain/`) es puro, sin React ni DOM, y su cobertura debe ser ≥ 90 %.
- La UI y los textos están en español. Los tests de componentes consultan por rol o texto accesible.

## Comandos

- `npm test` · `npm run coverage` · `npm run e2e` · `npm run lint` · `npm run typecheck` · `npm run format` · `npm run validate:banks` · `npm run build`

## Estructura

- `src/domain/`: esquemas Zod y motor del juego (funciones puras).
- `src/store/`: stores de Zustand y persistencia en `localStorage` (borradores `respardy:drafts:v1`; partida en curso `respardy:play:v2`).
- `src/sync/`: protocolo entre ventanas (`BroadcastChannel` `respardy:sync:v1`, sin persistencia): la pantalla de juego es el líder y el presentador envía órdenes.
- `src/features/{home,editor,play,presenter,banks}/`: pantallas (`editor`: lista y formulario de partidas; `play`: juego; `presenter`: ventana privada `#/presentador` con la respuesta y los controles).
- `src/components/`: componentes reutilizables.
- `banks/*.json`: bancos de preguntas.
- `public/media/`: multimedia propia.
- `e2e/`: tests de Playwright.
