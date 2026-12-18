# Implementation Plan: Bancos de preguntas

**Branch**: `007-banks` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

## Summary

Los bancos son JSON que ya cumplen `BankSchema` (dominio, `schemaVersion: 1`, `CategorySchema` de las partidas): **no hay formato nuevo y `src/domain/` no cambia**. La feature añade, fuera del dominio, un módulo `src/features/banks/` con:

- **Lógica pura** (`bankOps.ts`, `bankImport.ts`): adaptar una selección del banco a las filas de un borrador (ordenar por valor, asignar fila por posición, rellenar con abiertas vacías, rechazar exceso, ids nuevos, nombres únicos «(2)», retirar la categoría marcador vacía), exportar categorías como banco y analizar un archivo de banco con mensajes en español (incluido «esto es una partida»).
- **Catálogo** (`catalog.ts` + `bankStore.ts`): los `banks/*.json` se **empaquetan en el build** con `import.meta.glob` (eager) y se validan también en ejecución; los bancos importados viven en un store de Zustand **sin persistencia** (se pierden al recargar, y la UI lo avisa).
- **UI** en el editor del borrador: «Añadir desde un banco» (diálogo: lista → detalle con casillas → añadir; importar) y «Guardar como banco» (diálogo: título, descripción, categorías → descarga JSON), con un `Dialog` modal genérico (foco atrapado, Escape, retorno del foco).
- **Dos bancos incluidos** (`cultura-general`, `fiesta-multimedia`) con medios propios generados por un script (audio WAV, vídeo WebM, imágenes SVG; dedicados al dominio público) y `scripts/validate-banks.ts` real (valida con `validateBank`, errores en español, falla el CI).

Decisiones en [research.md](./research.md); entidades en [data-model.md](./data-model.md); formato, API pura y UI en [contracts/](./contracts/); validación en [quickstart.md](./quickstart.md).

## Technical Context

**Language/Version**: TypeScript (strict), React 19, Vite 8

**Primary Dependencies**: las existentes. **Sin dependencias nuevas**: `import.meta.glob` es de Vite, la descarga/lectura usa `Blob`/`File`/`input[type=file]` como ya hace el editor, y el diálogo es un componente propio como `ConfirmDialog`. Las herramientas de generación de medios (ffmpeg de Playwright, Python estándar) se usan una vez y no son dependencias del proyecto.

**Storage**: ninguno nuevo. Los bancos importados están en memoria; `respardy:drafts:v1` solo cambia porque el borrador editado se guarda como siempre. Sin cambios en `respardy:play:v2`.

**Testing**: Vitest (lógica pura; script de validación; store; componentes con Testing Library por rol o texto accesible) y Playwright (elegir banco → añadir → jugar; importar; offline).

**Target Platform**: navegadores modernos; GitHub Pages bajo `/respardy/` con `HashRouter`.

**Project Type**: web estática (SPA).

**Performance Goals**: abrir el selector y añadir una categoría de forma instantánea (< 100 ms); sin red.

**Constraints**: dominio sin cambios; sin `localStorage` nuevo; sin servicios externos (los bancos funcionan sin conexión tras cargar; los archivos de medios dependen del acceso al propio sitio); respuestas y secretos ocultos al explorar; teclado y proyector.

**Scale/Scope**: 2 bancos de unas 4–6 categorías; umbral de revisión del empaquetado: 250 KiB de JSON de bancos en total (ver R2).

## Constitution Check

_GATE: pasa antes de la fase 0 y tras el diseño (v1.0.1)._

- **I. Spec primero**: spec → plan → tareas → implementación en `specs/007-banks`; los ajustes surgidos del diseño (retirar categoría marcador, texto de «Importar JSON», sin YouTube) se han llevado antes a la spec. ✔
- **II. Test primero**: cada tarea de código tiene antes su test rojo (en `tasks.md`); el e2e se escribe antes de cerrar la UI y se informa de lo que no se vio en rojo. ✔
- **III. Dominio puro**: no cambia. `validateBank`/`BankSchema` ya están y cubren «validación de bancos». La adaptación a filas y la exportación son **orquestación de edición** sobre un borrador, igual que `draftOps.ts` (que la 003 puso en el editor, no en el dominio), y van en `src/features/banks/` como funciones puras sin React ni DOM. Se reutiliza `newId` de `draftOps`. ✔
- **IV. Datos validados**: un único esquema (`BankSchema`, versionado); los archivos de `banks/` se validan en CI con `npm run validate:banks` y de nuevo en ejecución; lo exportado se valida con `validateBank` antes de descargar. ✔
- **V. Aula y fiesta**: UI en español, diálogo con foco atrapado, Escape y retorno del foco, avisos con `role="status"`/`alert`, tipo de pregunta en texto; **la exploración nunca muestra respuestas ni secretos**. ✔
- **VI. Simplicidad**: sin backend, cuentas ni almacenamiento nuevo, sin dependencias nuevas. Abstracciones añadidas: `Dialog` genérico (el `ConfirmDialog` actual solo sirve para confirmar), catálogo con store en memoria y módulo puro de operaciones. Ver Complexity Tracking. ✔

**Re-evaluación tras el diseño**: sin cambios; no hace falta enmendar la constitución.

## Project Structure

### Documentation (this feature)

```text
specs/007-banks/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── bank-format.md   # formato del banco (el de dominio), ejemplo y reglas de exportación
│   ├── banks-api.md     # API pura del módulo y del script de validación
│   └── ui.md            # botones, diálogos, textos y nombres accesibles
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
banks/
├── cultura-general.json        # NUEVO: abiertas, opciones, imagen
└── fiesta-multimedia.json      # NUEVO: audio, vídeo y los tres retos
public/media/
├── banco-*.{wav,webm,svg}      # NUEVO: medios propios (dominio público)
└── LICENCIA.md                 # NUEVO: autoría y licencia de cada medio
scripts/
├── validate-banks.ts           # REESCRITO: valida con validateBank y sale con fallo si hay errores
├── bankCheck.ts                # NUEVO: parte pura (texto de archivo → líneas de informe)
├── bankCheck.test.ts
└── generate-bank-media.py      # NUEVO: genera los medios (reproducible)
src/
├── components/
│   └── Dialog.tsx              # NUEVO: modal genérico (foco, Escape, retorno)
├── features/banks/             # NUEVO
│   ├── bankOps.ts              # addFromBank, exportBank, tipos de Selection/AddResult (puro)
│   ├── bankImport.ts           # parseBank (puro, mensajes en español)
│   ├── catalog.ts              # bancos incluidos (import.meta.glob eager + validación)
│   ├── bankStore.ts            # Zustand sin persist: importados, errores, aviso
│   ├── BankPicker.tsx          # diálogo «Añadir desde un banco»
│   ├── BankDetail.tsx          # categorías y preguntas con casillas
│   ├── SaveBankDialog.tsx      # diálogo «Guardar como banco»
│   └── *.test.ts(x)
├── features/editor/
│   ├── EditorPage.tsx          # + dos botones y sus diálogos
│   └── exportImport.ts         # + downloadFile(name, text) compartido con downloadGame
e2e/banks.spec.ts               # NUEVO
tsconfig.node.json              # moduleResolution bundler para que scripts importen src/domain
```

**Structure Decision**: módulo propio `src/features/banks/` (ya citado en CLAUDE.md), con lógica pura separada de React. El dominio no se toca. El script de CI y la app comparten `validateBank`.

## Complexity Tracking

| Abstracción                                | Por qué hace falta                                                                                                                                            | Alternativa más simple rechazada                                                                   |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `Dialog` genérico                          | El selector y el de guardar necesitan contenido libre, enlaces y casillas; `ConfirmDialog` solo tiene Cancelar/Confirmar y atrapa el foco solo entre `button` | Reutilizar `ConfirmDialog`: no atrapa el foco en casillas/inputs                                   |
| `bankStore` en memoria                     | Los bancos importados han de sobrevivir al cerrar/abrir el diálogo sin persistir                                                                              | Estado local del diálogo: se perdería al cerrarlo, y el usuario tendría que reimportar en cada uso |
| `scripts/bankCheck.ts` separado del script | Poder probar la validación con Vitest sin ejecutar el proceso                                                                                                 | Probar solo con `execFile`: lento y frágil                                                         |
