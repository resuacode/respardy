# Research: Editor de partidas

## R1. Cómo llega la partida a `#/jugar` y qué pasa con el estado guardado de la 002

- **Decisión**: la partida en curso se guarda como **instantánea completa**: `respardy:play:v2` = `{ version: 2, game, state }`. `#/jugar` reanuda desde ahí (`playStore.resume()`); el editor la sustituye con `playStore.start(game)` y navega a `/jugar`. Sin partida en curso, `#/jugar` muestra "No hay ninguna partida en curso" con enlace al editor. La prop `game` de `PlayPage` y `init(input)` se conservan (los tests de la 002 siguen valiendo).
- **Cambio de partida**: «Jugar» desde el editor
  - sin partida en curso, o con una terminada o sin jugadas → empieza directamente;
  - con la **misma** partida (mismo `id` y contenido idéntico a la instantánea) → reanuda;
  - en cualquier otro caso (otro `id`, o el mismo editado) y con jugadas sin terminar → diálogo de confirmación («Empezar partida nueva» / «Cancelar»); si hay confirmación, se descarta el estado anterior.
- **Rationale**: la 002 descartaba el estado si el `gameId` no coincidía y no guardaba la partida, de modo que tras recargar no había de dónde sacarla. La instantánea hace la partida en curso independiente de editar o borrar el borrador (no se puede "romper" una partida jugándose con una referencia a categorías que ya no existen) y no exige claves ni ids en la URL.
- **Migración v1**: si existe `respardy:play:v1` con `gameId` igual al del ejemplo, se adopta con la partida de muestra como instantánea y se borra la clave antigua; cualquier otro v1 se borra sin aviso (era el ejemplo o corrupto). Son ~10 líneas y evitan perder una partida en curso del despliegue actual.
- **Alternativas**: (a) ruta `/jugar/:id` leyendo el borrador: rompe la regla "se abre en `#/jugar`" y deja la partida a merced de ediciones; (b) pasar la partida por el estado del router: se pierde al recargar; (c) mantener v1 y un puntero al borrador: no aísla de ediciones.

## R2. Modelo de edición: borrador = `Game` sin garantías

- **Decisión**: un borrador es un objeto con la forma de `Game` (tipo del dominio) que puede incumplir el esquema. Cada cambio se aplica con funciones puras (`draftOps`) y la validez sale **solo** de `validateGame(draft)` (memoizado). Los campos numéricos vacíos se guardan como `0` (inválidos para el motor, que lo explica) y `timeLimit` vacío como `undefined`.
- **Invariante del editor**: `category.questions[i].points === rows[i]` en todas las categorías (alta, baja y cambio de valor de fila actúan a la vez sobre las filas y sus preguntas). Es una comodidad de edición, no una regla de validez: las que cuentan siguen siendo las del motor. Al abrir un borrador importado se reordenan las preguntas por fila cuando es posible.
- **Alternativas**: tipo `DraftGame` con campos opcionales (duplica el esquema); validar con Zod propio (prohibido por la petición).

## R3. Errores junto al campo a partir de `ValidationError.path`

- **Decisión**: el `path` técnico se serializa como id de DOM (`f-categories-1-questions-0-options`). Función pura `anchorFor(path)`: sube por el path hasta el primer ancla que el editor pinta (lista cerrada de patrones: título, `rows`, `rows.i`, `teams.i.{name,color,members,members.k}`, `settings.*`, `categories.i.{name,mode,questions}`, `...questions.j.{type,prompt,answer,timeLimit,options,options.k,correctIndex,media.*,revealSteps,src,kind,secret}`). Cada campo/bloque muestra los errores cuyo ancla es él, con `aria-invalid`, `aria-describedby` y texto "Error: …" (no solo color). El resumen enlaza al ancla y la enfoca.
- **Test de cobertura (SC-002)**: una batería de partidas rotas (una por regla del esquema) comprueba que ningún error queda sin ancla.
- **Alternativas**: registro de campos por contexto de React (más complejo, más difícil de testear); mostrar `location` en el resumen únicamente (huérfano, incumple la petición).

## R4. Almacenamiento de borradores

- **Decisión**: `respardy:drafts:v1` = `{ version: 1, drafts: [{ game, createdAt, updatedAt }] }`. Carga tolerante: JSON roto o versión desconocida → se copia el texto original a `respardy:drafts:v1:backup` **antes** de la primera escritura y se avisa; entradas sueltas ilegibles (sin `game.id` de texto, etc.) se omiten y se cuentan en el aviso. No se valida con `validateGame` al cargar (un borrador puede ser inválido). Fallo de escritura → aviso persistente con botón «Exportar». Autoguardado en cada cambio (sin debounce: son kilobytes).
- **Alternativas**: IndexedDB (YAGNI); guardar solo borradores válidos (pierde trabajo).

## R5. Exportar e importar

- **Decisión**: exportar = `Blob` JSON con sangría y descarga por `<a download>` (`{título-slug}.json`); importar = `<input type="file" accept="application/json">`, límite 2 MiB, `JSON.parse` + `validateGame`; si es válido se guarda el **valor validado** (con defaults) como borrador nuevo; id repetido → id nuevo + aviso. Errores de JSON roto se muestran como un error de lista en español. La partida de muestra se importa con el mismo camino (botón «Importar partida de muestra»).
- **Alternativas**: arrastrar y soltar (YAGNI), pegar JSON (no pedido).

## R6. Constitución, principio VI

- **Decisión**: enmienda **PATCH 1.0.0 → 1.0.1** (aclaración), a aplicar con `/speckit-constitution` en la tarea de cierre: "Solo se guardan en local los borradores de partidas y la partida en curso (con su propia copia de la partida), en `localStorage`, con exportación e importación en JSON; nunca resultados, cuentas ni datos personales". Convierte la excepción documentada de la 002 en regla.
- **Alternativa**: dejar la excepción sin enmendar (incoherente con la 003, que añade una clave más).

## R7. Identificadores y pantallas

- Ids de partida/categoría/equipo: `crypto.randomUUID()` recortado (`c-3f9a1b2c`), con respaldo para entornos sin él. Rutas: `/editor` (lista) y `/editor/:id` (formulario), dentro de `HashRouter`. Sin dependencias nuevas (formularios controlados de React; estado en un store de Zustand `draftStore`).

## R8. Dominio

- **No se modifica.** `validateGame` ya devuelve todos los errores con `path`; las plantillas de partida nueva y las operaciones de edición son del editor (`src/features/editor`), no reglas del juego.
