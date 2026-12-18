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
- `src/media/`: reproducción sin React (005): fragmento y pistas (`clip.ts`), controlador, motores de archivo y de YouTube (`youtubeEngine.ts`, API de iframe cargada bajo demanda, dominio `youtube-nocookie.com`).
- `src/challenge/`: reglas del reto sin React (006): `ChallengeView` (`phase` `preparation|running|judging` y `actor`), comandos y transiciones puras. La vista vive en el store, fuera de `rev`, se publica en la instantánea (`challenge`) y se cambia con órdenes `{kind:'challenge'}`; no se persiste.
- `src/features/{home,editor,play,presenter,banks,media,challenge}/`: pantallas (`editor`: lista y formulario de partidas; `play`: juego; `presenter`: ventana privada `#/presentador` con la respuesta y los controles; `media`: reproductor y controles de audio/vídeo/imagen; `challenge`: dinámica del reto (006): `ChallengeStage` y `ChallengeControls` (compartidos con el presentador), `ChallengeTimer` (corre solo en `running`) y `Whiteboard` (pizarra SVG con eventos de puntero para el dibujo; sus trazos son locales a la pantalla de juego, no se sincronizan ni se guardan). «Ver secreto» es estado local de la ventana del presentador; la pantalla de juego solo pinta el secreto tras revelar, y `markCorrect`/`markWrong`/revelar exigen la fase `judging` en un reto (puerta en el store). El estado de reproducción `playback` vive en el store, fuera de `rev`, y se publica en la instantánea; las órdenes `{kind:'media'}` las aplica la pantalla de juego).
- `src/components/`: componentes reutilizables.
- `banks/*.json`: bancos de preguntas.
- `public/media/`: multimedia propia (`prueba-*` son medios de prueba para los tests).
- `e2e/`: tests de Playwright.
