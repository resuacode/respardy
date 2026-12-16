<!--
Sync Impact Report
- Version: 1.0.0 → 1.0.1 (PATCH: aclaración)
- Principios modificados: VI (Simplicidad) — la segunda frase pasa a incluir la partida en curso, que la 002 ya guardaba como excepción
- Secciones añadidas/eliminadas: ninguna
- Plantillas revisadas: plan-template.md ✅, spec-template.md ✅, tasks-template.md ✅ (sin cambios)
- TODOs pendientes: ninguno
-->

# Respardy Constitution

## Core Principles

### I. Spec primero (SDD)
Toda funcionalidad nace como una especificación en `specs/NNN-nombre/spec.md` (con `/speckit-specify`), seguida de plan (`/speckit-plan`) y tareas (`/speckit-tasks`) antes de escribir código de producción. La spec describe **qué** y **por qué** desde el punto de vista de quien presenta o juega, nunca el cómo. Cada historia de usuario tiene criterios de aceptación Given/When/Then verificables. Si durante la implementación cambia el comportamiento, se actualiza primero la spec.

### II. Test primero (TDD) — NO NEGOCIABLE
Ciclo rojo → verde → refactor estricto: cada criterio de aceptación se traduce en un test que falla **antes** de escribir la implementación, y no se escribe código de producción sin un test que lo exija. En `tasks.md` las tareas de test preceden siempre a las de implementación. Tipos de test:
- **Unitarios** (Vitest) para el dominio y utilidades puras.
- **Componentes** (Vitest + Testing Library) consultando por rol o texto accesible, nunca por clases CSS.
- **E2E** (Playwright) para los flujos críticos: crear partida, jugar una casilla y puntuar.

### III. Dominio puro y desacoplado
Las reglas del juego (puntuación, turnos, robo, deshacer, validación de partidas y bancos) viven en `src/domain/` como funciones puras y tipos/esquemas Zod, sin React, sin DOM y sin `localStorage`. La UI y los stores (Zustand) solo orquestan el dominio. La cobertura de `src/domain/` es ≥ 90 % y la impone el CI.

### IV. Datos declarativos y validados
Partidas, categorías, preguntas y bancos son JSON que cumple un único esquema Zod versionado (`schemaVersion`). Los bancos de `banks/*.json` se validan en CI (`npm run validate:banks`). Los tipos de pregunta forman una unión discriminada por `type`: añadir un tipo nuevo exige actualizar el esquema, el editor y el renderizado, con sus tests.

### V. Pensado para el aula y la fiesta
La interfaz está en español y se lee en un proyector a distancia: tipografía grande, alto contraste, controles operables con teclado y foco visible, y nada esencial que dependa solo del color. El presentador controla la partida desde un único dispositivo. Las respuestas y secretos de las pruebas nunca se muestran por accidente: siempre hay una acción explícita de "revelar".

### VI. Simplicidad (YAGNI)
Es una web estática sin backend, sin cuentas y sin persistencia de resultados. Solo se guardan en local (`localStorage`) los borradores de partidas y la partida en curso (con su propia copia de la partida), con exportación e importación en JSON. Toda dependencia o abstracción nueva tiene que justificarse en el plan de la feature.

## Restricciones técnicas

- React + TypeScript (strict) + Vite. Zustand para estado, Zod para esquemas y React Router con `HashRouter`.
- Despliegue en GitHub Pages bajo `https://resuacode.es/respardy/` (`base: '/respardy/'`). Nada de rutas que requieran reescrituras del servidor.
- Multimedia: YouTube (videoId con inicio y fin) o archivos en `public/media/` o una URL directa. No se suben al repo archivos con derechos de autor sin permiso, y se prefieren los enlaces.
- Las herramientas de calidad son oxlint, Prettier y `tsc -b`, y todas deben pasar.

## Flujo de desarrollo

1. `/speckit-specify`, luego `/speckit-clarify` (si hay ambigüedad), `/speckit-plan`, `/speckit-tasks`, `/speckit-analyze` y por último `/speckit-implement`.
2. Una rama por feature (`NNN-nombre`), que se integra en `main` cuando el CI está en verde.
3. Puerta de calidad (CI): lint, formato, typecheck, tests con cobertura, validación de bancos y e2e. El despliegue a Pages solo se ejecuta si el CI pasa en `main`/`master`.
4. Commits pequeños que dejan los tests en verde.

## Governance

Esta constitución prevalece sobre cualquier otra práctica del proyecto. Cada plan incluye un "Constitution Check" que verifica los principios I–VI, y cualquier excepción se documenta y justifica en la sección "Complexity Tracking" del plan. Las enmiendas se hacen con `/speckit-constitution` y siguen semver: MAJOR si se elimina o redefine un principio, MINOR si se añade un principio o una sección y PATCH si son aclaraciones.

**Version**: 1.0.1 | **Ratified**: 2026-12-16 | **Last Amended**: 2026-12-16
