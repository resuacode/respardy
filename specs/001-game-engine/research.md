# Research: Motor de partida (001)

No quedaron puntos "NEEDS CLARIFICATION" en el Technical Context. Estas son las decisiones técnicas tomadas.

## R1. Validación con Zod 4

- **Decision**: esquemas Zod 4 con `z.discriminatedUnion('type', …)` para las preguntas y `z.discriminatedUnion('kind', …)` para los fragmentos. Las reglas cruzadas (una pregunta por valor de fila, unicidad de nombres e ids, `start < end`, opción correcta única, `revealSteps` crecientes dentro del fragmento) van en `.superRefine` y añaden issues con `path` exacto. Se valida siempre con `safeParse`.
- **Rationale**: los tipos TS se infieren de los esquemas (`z.infer`), así que hay una única fuente de verdad. `safeParse` acumula **todos** los issues (SC-005) y el `path` permite construir la ubicación legible.
- **Alternatives considered**: JSON Schema + Ajv (duplica tipos y da mensajes peores en español) y validación manual (mucho código y propensa a huecos).

## R2. Mensajes de error en español con ubicación

- **Decision**: un formateador propio `formatIssues(issues, input)` recorre el `path` de cada issue y lo traduce usando los datos de entrada. Por ejemplo, `['categories', 1, 'questions', 2, 'options']` se convierte en «Categoría 2 «Música» › pregunta de 300 › opciones». Los mensajes de las reglas propias se escriben ya en español en el `superRefine`. Para los issues genéricos de Zod (tipo incorrecto, campo requerido, demasiado corto…) se usa un mapa propio de códigos a texto en español.
- **Rationale**: FR-008 y SC-005 exigen identificar el elemento sin leer el archivo. Los locales incluidos en Zod no conocen el dominio (nombres de categoría, valores de pregunta).
- **Alternatives considered**: `z.config(z.locales.es())` sin más (traduce, pero sin contexto de dominio). Se puede combinar como respaldo para códigos no mapeados.

## R3. Versionado del esquema

- **Decision**: campo `schemaVersion: z.literal(1)`. Antes del parseo completo se hace una comprobación previa: si falta o es distinta de 1, se devuelve un único error «Versión de esquema no soportada: X (se esperaba 1)».
- **Rationale**: FR-009. Evita una cascada de errores irrelevantes cuando el documento es de otra versión. Las migraciones quedan fuera de alcance hasta que exista la v2.

## R4. Modelo de resultado de las acciones

- **Decision**: `applyAction` devuelve `Result<GameState, Rejection>`, es decir, `{ ok: true, value }` o `{ ok: false, error: { code, message } }`. Nunca lanza excepciones por reglas de juego. Los `code` son un enum de cadenas (`CELL_USED`, `NO_ACTIVE_CELL`, `STEAL_DISABLED`, `TEAM_ALREADY_TRIED`, `GAME_FINISHED`, `NOTHING_TO_UNDO`, `UNKNOWN_TEAM`, `UNKNOWN_CELL`, `ZERO_ADJUSTMENT`, `INVALID_ADJUSTMENT`, `STEAL_NOT_AVAILABLE`, `ACTIVE_CELL_PRESENT`, `AWAITING_STEAL`).
- **Rationale**: FR-012. La UI podrá mostrar `message` en español y los tests pueden comprobar `code`, que es estable. Es explícito y tipado.
- **Alternatives considered**: lanzar excepciones (contamina la UI con try/catch y es menos testeable) o devolver el mismo estado sin motivo (incumple FR-012).

## R5. Deshacer: instantáneas vs. event sourcing

- **Decision**: cada `HistoryEntry` guarda `{ action, before }`, donde `before` es el estado previo sin su historial. `undo` restaura `before` y quita la entrada. `undo` no se registra a sí mismo.
- **Rationale**: es trivialmente correcto (SC-004: deshacer N veces devuelve el estado exacto) y O(1) por acción. El tamaño (≈200 estados pequeños) es despreciable. Es fácil de serializar.
- **Alternatives considered**: event sourcing con replay desde el estado inicial (correcto también, pero O(n) por deshacer y acopla la corrección de `undo` a la de todos los handlers). Se descarta por simplicidad (principio VI).

## R6. Identificación de casillas, equipos y categorías

- **Decision**: categorías y equipos llevan un `id` (string no vacío, único dentro de la partida) además del nombre. Una casilla se identifica por `{ categoryId, value }` y su clave serializable es `` `${categoryId}:${value}` ``. `usedCells` se guarda como array ordenado de claves (serializable a JSON), no como `Set`.
- **Rationale**: los nombres se pueden editar (feature 003) y los ids son estables. Los arrays y objetos planos permiten guardar el estado en JSON si en el futuro hiciera falta.

## R7. Inmutabilidad y determinismo

- **Decision**: los handlers construyen objetos nuevos con spread y no mutan nunca la entrada. En los tests se aplica `Object.freeze` en profundidad a `game` y `state` para detectar mutaciones. No se usa reloj ni aleatoriedad (FR-025).
- **Alternatives considered**: Immer (dependencia extra innecesaria para un estado tan pequeño).

## R8. Entorno de test del dominio

- **Decision**: los tests de `src/domain/**` usan el entorno `node` (con un comentario `// @vitest-environment node` o con `test.projects`/`environmentMatchGlobs`), que es más rápido y garantiza que no se usa el DOM. Habrá un test de "simulación completa" (SC-003) y un test de propiedades sencillo (secuencias pseudoaleatorias con semilla fija, deshacer todo y comparar con el estado inicial) para SC-004, sin dependencias extra.
- **Alternatives considered**: fast-check (sería útil, pero es una dependencia nueva; se puede reconsiderar si los tests manuales se quedan cortos).
