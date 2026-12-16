# Implementation Plan: Reproducción multimedia

**Branch**: `005-media-playback` | **Date**: 2026-12-16 | **Spec**: [spec.md](./spec.md)

## Summary

Las preguntas de audio, vídeo e imagen se reproducen en la pantalla de juego (`#/jugar`, el líder de la 004). El estado de reproducción (`idle | playing | paused | ended | error`, pista actual, bloqueo de autoplay) vive en el store de juego, **fuera de `rev`** (como el tiempo restante), se publica en la instantánea y se muta solo con **órdenes de reproducción** (`{kind:'media', command}`) que el líder valida y aplica, tanto si vienen del presentador como de los botones de la propia pantalla (un único camino). El reproductor real es un _motor_ intercambiable detrás de una interfaz mínima: `HTMLMediaElement` para archivos y el reproductor incrustado de YouTube (`youtube-nocookie.com`, API de iframe cargada bajo demanda) para YouTube; un controlador puro del fragmento (inicio, fin, pista) se prueba con un motor falso y temporizadores simulados. El autoplay se resuelve con un botón «Reproducir» explícito y un texto que explica el porqué; si una orden remota es bloqueada por el navegador, el presentador ve qué hacer. La privacidad se mantiene con nombres accesibles neutros y una **cubierta opaca** sobre el vídeo de YouTube salvo mientras suena.

Decisiones en [research.md](./research.md); entidades en [data-model.md](./data-model.md); protocolo y UI en [contracts/](./contracts/); validación en [quickstart.md](./quickstart.md).

## Technical Context

**Language/Version**: TypeScript (strict), React 19, Vite

**Primary Dependencies**: las existentes. **Sin dependencias nuevas** (ni npm ni `@types/youtube`: los tipos mínimos del reproductor se declaran a mano). El script `https://www.youtube.com/iframe_api` se inyecta en tiempo de ejecución solo cuando hay una pregunta de YouTube.

**Storage**: ninguno nuevo. El estado de reproducción no se persiste (FR-017); `respardy:play:v2` y `respardy:drafts:v1` no cambian.

**Testing**: Vitest (unitarios del cálculo del fragmento y del controlador con motor falso; componentes con Testing Library y motor falso inyectado por contexto; store y protocolo), Playwright con un WAV y una imagen propios en `public/media/` (sin internet).

**Target Platform**: navegadores modernos en el mismo equipo; GitHub Pages.

**Project Type**: web estática (SPA).

**Performance Goals**: orden → reflejo < 1 s (SC-003); parada en el fin del fragmento con error < 0,5 s (consulta cada 100 ms); mensaje de fallo < 10 s (SC-004).

**Constraints**: `src/domain/` no cambia; nada de la respuesta en nombres accesibles ni texto antes de revelar; sin sonido sin gesto del usuario; sin sonido de la pregunta anterior (SC-007).

**Scale/Scope**: 1 reproductor activo; instantánea + ~60 bytes.

## Constitution Check

_GATE: pasa antes de la fase 0 y tras el diseño (v1.0.1)._

- **I. Spec primero**: spec → plan → tareas → implementación en `specs/005-media-playback`. ✔
- **II. Test primero**: cada tarea de código tiene antes su test rojo (en `tasks.md`). ✔
- **III. Dominio puro**: `src/domain/` no cambia. El cálculo del fragmento y de las pistas, y el controlador, son TypeScript sin React en `src/media/` (con su propia suite). Se justifica fuera del dominio porque son reglas de _reproducción_ (tiempos de un medio, no de puntuación ni de turnos) y dependen de la URL base; no se mezclan con el motor del juego. ✔
- **IV. Datos validados**: no cambia el esquema de preguntas; los mensajes nuevos del canal se validan con Zod. ✔
- **V. Aula y fiesta**: botones grandes y con nombre en español, foco visible, operable con teclado, estado en texto (no solo color); la respuesta solo aparece al revelar y los nombres accesibles del medio son neutros. ✔
- **VI. Simplicidad**: sin dependencias ni almacenamiento nuevos. Abstracciones añadidas y su justificación: (a) `MediaEngine` (dos implementaciones reales: archivo y YouTube; imprescindible para probar sin internet) y (b) el controlador del fragmento (lógica compartida por ambos motores). Ver Complexity Tracking. ✔

**Re-evaluación tras el diseño**: sin cambios; no hace falta enmendar la constitución.

## Project Structure

### Documentation (this feature)

```text
specs/005-media-playback/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── sync-protocol-delta.md   # cambios al protocolo de la 004
│   └── ui.md                    # controles, textos y nombres accesibles
├── checklists/requirements.md
└── tasks.md                     # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── media/                        # NUEVO: lógica de reproducción sin React
│   ├── clip.ts                   # fragmento y pistas, URL de archivo y de YouTube (puro)
│   ├── controller.ts             # controlador del fragmento sobre un MediaEngine
│   ├── engine.ts                 # interfaz MediaEngine + mensajes de error
│   ├── playback.ts               # PlaybackView (esquema Zod) y MediaCommand
│   ├── htmlEngine.ts             # motor de <audio>/<video>
│   └── youtubeEngine.ts          # motor del reproductor de YouTube (API de iframe)
├── sync/
│   ├── protocol.ts               # + orden `media`, + `playback` en Snapshot
│   ├── leader.ts                 # publica también al cambiar `playback`
│   └── presenterLink.ts          # guarda `playback` de la instantánea
├── store/playStore.ts            # + playback, request, mediaCommand, reportPlayback
├── features/
│   ├── media/                    # NUEVO: UI de reproducción
│   │   ├── MediaStage.tsx        # reproductor en la pantalla de juego (líder)
│   │   ├── MediaControls.tsx     # controles + estado (los usan juego y presentador)
│   │   ├── useClipPlayer.ts      # une motor, controlador y store
│   │   ├── engineContext.ts      # fábrica de motores inyectable
│   │   └── media.css
│   ├── play/QuestionBody.tsx     # ranura `media`; desaparecen los marcadores de audio/vídeo/imagen
│   └── presenter/PresenterQuestion.tsx  # controles y estado de la reproducción
public/media/                     # prueba-tono.wav y prueba-imagen.svg (e2e y partida de muestra)
e2e/media.spec.ts
```

**Structure Decision**: web estática existente; lógica de reproducción pura en `src/media/`, UI en `src/features/media/`, sincronización reutilizando `src/sync/`. Se actualiza `CLAUDE.md` con las dos carpetas nuevas.

## Complexity Tracking

| Elemento añadido                               | Por qué hace falta                                                                             | Alternativa más simple descartada                                                                                          |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Interfaz `MediaEngine` (2 implementaciones)    | Archivo y YouTube se controlan con APIs distintas; el controlador y los tests no deben saberlo | `if (kind === 'youtube')` repartido por los componentes: no se puede probar sin internet y duplica la lógica del fragmento |
| Carga dinámica del script de la API de YouTube | Es la forma documentada de recibir eventos de estado y errores del reproductor                 | Iframe sin API: no se puede parar en el fin, ni pausar, ni detectar fallos. Paquete npm: dependencia nueva sin necesidad   |
| `playback` fuera de `rev`, con orden `media`   | Que el fin natural de un fragmento no invalide el «Acierto» que el presentador ya iba a pulsar | Subir `rev` en cada cambio: rechazos espurios («La partida ha cambiado») justo cuando termina el audio                     |
