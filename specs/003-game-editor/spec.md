# Feature Specification: Editor de partidas

**Feature Branch**: `003-game-editor`

**Created**: 2026-12-16

**Status**: Draft

**Input**: User description: "Editor de partidas para el presentador: crear, editar, duplicar y borrar partidas (título, valores de fila, equipos, ajustes y categorías con una pregunta por cada valor); formularios por tipo de pregunta (abierta, opciones, audio, vídeo, imagen y reto); validación en vivo con los errores en español junto al campo y sin poder jugar mientras haya errores; borradores guardados en el navegador, exportar e importar JSON; desde el editor, «Jugar» abre la partida en la pantalla de juego y sustituye al ejemplo; el ejemplo se conserva como partida de muestra importable."

## Contexto

Hasta ahora la pantalla de juego (feature 002) solo podía jugar una partida de ejemplo incluida en el repositorio. Esta feature da al presentador la herramienta para preparar sus propias partidas antes de la clase o la fiesta, guardarlas, compartirlas como archivo y lanzarlas. Quedan fuera los bancos de preguntas (004), la reproducción de audio, vídeo e imagen (005) y la dinámica de los retos (006): aquí esos tipos de pregunta solo se **editan**.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Crear una partida mínima y jugarla (Priority: P1)

El presentador abre el editor, crea una partida nueva, le pone título, define equipos y categorías con una pregunta por cada valor de fila, y pulsa «Jugar». La partida se abre en la pantalla de juego y se puede jugar una casilla y puntuar.

**Why this priority**: Es el flujo de principio a fin que da sentido al editor: sin él, el presentador sigue atado al ejemplo.

**Independent Test**: Crear una partida con un título, dos equipos y una categoría con una pregunta abierta por valor, pulsar «Jugar», elegir una casilla, marcar acierto y comprobar el marcador.

**Acceptance Scenarios**:

1. **Given** el editor sin partidas, **When** el presentador crea una partida nueva, **Then** aparece un formulario con título, valores de fila, equipos, ajustes y categorías, en el que puede completar todos los datos.
2. **Given** una partida completa y sin errores, **When** pulsa «Jugar», **Then** se abre la pantalla de juego con esa partida (título, categorías, valores y equipos propios) y no con el ejemplo.
3. **Given** una partida con errores, **When** se mira «Jugar», **Then** está deshabilitado y se indica que hay errores que corregir.
4. **Given** una partida recién creada, **When** se muestra el formulario, **Then** ya contiene una estructura inicial editable (valores de fila, dos equipos y una categoría) para no empezar de cero.

---

### User Story 2 - Validación en vivo con errores junto al campo (Priority: P1)

Mientras el presentador edita, la partida se valida continuamente. Cada error se muestra en español junto al campo afectado, que queda resaltado de forma que no dependa solo del color, y hay un resumen de errores pendientes.

**Why this priority**: Evita descubrir un problema en mitad de la partida; es condición para poder jugar.

**Independent Test**: Dejar vacío el título y comprobar que aparece el mensaje junto al campo; corregirlo y comprobar que desaparece y «Jugar» se habilita.

**Acceptance Scenarios**:

1. **Given** un campo con valor no válido (título vacío, color de equipo mal escrito, opción correcta inexistente, fragmento con inicio posterior al fin…), **When** se edita, **Then** junto a ese campo aparece el mensaje de error en español y el campo queda marcado como no válido de forma accesible.
2. **Given** varios errores, **When** se corrige uno, **Then** desaparece solo ese y el resumen refleja los que quedan.
3. **Given** un error que afecta a una estructura y no a un campo concreto (por ejemplo, falta la pregunta de un valor de fila), **When** se muestra, **Then** aparece junto al bloque correspondiente (la categoría).
4. **Given** una partida sin errores, **When** se mira el editor, **Then** se indica que es válida y «Jugar» está habilitado.
5. **Given** que las reglas de validez de una partida cambian en el motor, **When** se edita, **Then** el editor aplica esas mismas reglas sin tener reglas propias duplicadas.

---

### User Story 3 - Gestionar varias partidas guardadas (Priority: P1)

El presentador tiene una lista de sus partidas guardadas en el navegador, con título y resumen, y puede crear, abrir para editar, duplicar y borrar. Los cambios se guardan solos como borrador, incluso si la partida aún tiene errores.

**Why this priority**: Preparar una partida lleva tiempo y debe sobrevivir a cerrar la pestaña.

**Independent Test**: Crear dos partidas, recargar la página y comprobar que ambas siguen en la lista; duplicar una y borrar la otra.

**Acceptance Scenarios**:

1. **Given** varias partidas guardadas, **When** se abre el editor, **Then** se listan todas con su título, nº de categorías y nº de equipos, y un indicador de si tienen errores.
2. **Given** una partida en edición, **When** se modifica cualquier campo, **Then** el cambio se guarda automáticamente sin pulsar nada, aunque haya errores.
3. **Given** una partida, **When** se pulsa «Duplicar», **Then** aparece una copia independiente con título «{título} (copia)» e identificador nuevo; editar la copia no cambia la original.
4. **Given** una partida, **When** se pulsa «Borrar», **Then** se pide confirmación explícita y, al confirmar, desaparece de la lista; si se cancela no ocurre nada.
5. **Given** que el almacenamiento del navegador está lleno o bloqueado, **When** se intenta guardar, **Then** se avisa al presentador de que los cambios no se están guardando y se le ofrece exportar la partida.
6. **Given** datos guardados corruptos o de una versión desconocida, **When** se abre el editor, **Then** no se pierde nada de forma silenciosa: se avisa y las partidas legibles siguen disponibles.

---

### User Story 4 - Formularios por tipo de pregunta (Priority: P2)

Cada casilla (categoría × valor) tiene una pregunta cuyo tipo elige el presentador, y el formulario muestra solo los campos de ese tipo.

**Why this priority**: Cubre la variedad de preguntas, pero con solo preguntas abiertas ya se puede jugar (historia 1).

**Independent Test**: Cambiar el tipo de una casilla a «opciones», añadir opciones, marcar la correcta y comprobar que se guarda y valida; repetir con cada tipo.

**Acceptance Scenarios**:

1. **Given** una casilla, **When** se elige el tipo, **Then** se muestran los campos propios: **abierta** (enunciado, respuesta), **opciones** (enunciado, de 2 a 6 opciones con una marcada como correcta), **audio** y **vídeo** (enunciado, respuesta, origen del medio —YouTube o archivo/URL—, inicio y fin; el audio, además, pasos de revelado), **imagen** (enunciado, respuesta, origen de la imagen) y **reto** (tipo de reto —imitación, dibujo o mímica—, enunciado y secreto).
2. **Given** cualquier tipo, **When** se muestra el formulario, **Then** se puede indicar un tiempo propio de la pregunta (opcional); si se deja vacío se usa el de la partida.
3. **Given** una pregunta de opciones con 6 opciones, **When** se intenta añadir otra, **Then** no se permite; con 2 opciones no se permite quitar más.
4. **Given** una pregunta con contenido ya escrito, **When** se cambia de tipo, **Then** se conservan los campos comunes (enunciado, respuesta, tiempo) y se descartan los propios del tipo anterior.
5. **Given** una pregunta de audio, vídeo, imagen o reto, **When** se edita, **Then** no hay reproducción ni dinámica de reto: solo los campos.

---

### User Story 5 - Exportar e importar partidas en JSON (Priority: P2)

El presentador puede descargar una partida como archivo JSON (para copia de seguridad o para pasarla a otro dispositivo) e importar un archivo JSON. El import se valida: si hay errores, se muestran todos y no se pierde nada de lo guardado.

**Why this priority**: Permite compartir y no depender de un solo navegador, pero no bloquea jugar.

**Independent Test**: Exportar una partida, borrarla, importar el archivo y comprobar que reaparece idéntica; importar un archivo inválido y comprobar que se listan los errores.

**Acceptance Scenarios**:

1. **Given** una partida (con o sin errores), **When** se pulsa «Exportar», **Then** se descarga un archivo JSON con la partida tal como está.
2. **Given** un archivo JSON de una partida válida, **When** se importa, **Then** se añade a la lista como partida nueva y se puede abrir.
3. **Given** un archivo que no es JSON o que no cumple las reglas de partida, **When** se importa, **Then** se muestran todos los errores en español con su ubicación y no se añade nada.
4. **Given** una partida importada con el mismo identificador que una existente, **When** se importa, **Then** no se sobrescribe la existente: se añade como copia con identificador nuevo y se avisa.
5. **Given** la partida de muestra (la del ejemplo de la 002), **When** el presentador la importa desde la lista, **Then** se añade a sus partidas y puede editarla, duplicarla o jugarla.

---

### User Story 6 - Equipos, ajustes y valores de fila (Priority: P2)

El presentador define los equipos (nombre, color y miembros opcionales), los ajustes (penalizar fallos, permitir robo, tiempo por defecto) y los valores de fila, y la estructura de categorías se mantiene coherente con ellos.

**Why this priority**: Son los datos básicos de la partida; la historia 1 los usa en su mínimo.

**Independent Test**: Añadir un equipo con miembros, activar el robo, añadir un valor de fila y comprobar que cada categoría pide ahora una pregunta más.

**Acceptance Scenarios**:

1. **Given** el formulario de equipos, **When** se añade, edita o quita un equipo, **Then** cambia la lista; no se puede quitar el último equipo ni dejar menos de uno.
2. **Given** un equipo, **When** se elige su color, **Then** se puede hacer con un selector de color y el valor queda reflejado también como texto, y el nombre del equipo nunca depende solo del color para distinguirse.
3. **Given** un equipo, **When** se añaden miembros, **Then** se pueden añadir, reordenar o quitar; si no hay miembros, el equipo sigue siendo válido.
4. **Given** los ajustes, **When** se activa «Permitir robo» o «Penalizar fallos» o se cambia el tiempo por defecto, **Then** el cambio se guarda y la pantalla de juego lo respeta.
5. **Given** que se añade un valor de fila, **When** se muestra cada categoría, **Then** aparece una casilla nueva vacía para ese valor; si se quita un valor de fila, se retira la pregunta de ese valor tras confirmarlo cuando ya tenía contenido.
6. **Given** el modo de una categoría (equipo o individual), **When** se cambia, **Then** se guarda y la pantalla de juego lo respeta (el modo individual requiere equipos con miembros; si no los hay, el editor lo señala mediante la validación del motor, no con una regla propia).

---

### User Story 7 - Operar con teclado y en proyector (Priority: P3)

Todo el editor se puede usar con teclado y está pensado para leerse con comodidad, aunque el presentador lo use sobre todo en su portátil y no en el proyector.

**Why this priority**: Requisito de accesibilidad de la constitución; mejora el uso pero no añade capacidades.

**Independent Test**: Crear una partida mínima solo con teclado, sin ratón.

**Acceptance Scenarios**:

1. **Given** el editor, **When** se navega con Tab, **Then** todos los controles son alcanzables en un orden lógico con foco visible.
2. **Given** un formulario con errores, **When** se pulsa el enlace del resumen de errores, **Then** el foco va al campo afectado.
3. **Given** cualquier control, **When** se consulta con un lector de pantalla, **Then** tiene nombre accesible en español y los errores se asocian a su campo.

---

### Edge Cases

- Dos partidas con el mismo título: se permite; se distinguen por identificador (no se muestra al usuario) y por orden de creación.
- Título muy largo o con espacios en los extremos: se acepta tal cual salvo que el motor lo rechace (solo espacios = vacío).
- Se borra o se edita una partida mientras hay una partida en curso con ella: la partida en curso no cambia (se juega con una copia propia); al pulsar «Jugar» con una versión distinta se avisa antes de sustituirla (ver FR-026).
- Importar un archivo muy grande o que no sea texto: se rechaza con un mensaje claro sin bloquear la página.
- Importar una partida con `schemaVersion` desconocida: se rechaza con el mensaje del motor.
- Dos pestañas editando la misma partida: gana el último guardado; no hay fusión.
- Opciones duplicadas o vacías en una pregunta de opciones: las vacías las señala el motor; las duplicadas se permiten.
- Quitar una opción anterior a la correcta: la opción marcada como correcta sigue siendo la misma opción; si se quita la propia correcta, pasa a serlo la primera.
- Eliminar una categoría o un equipo que es el único: no se permite.
- Identificadores internos (categorías, equipos, partida): se generan solos y el presentador nunca tiene que escribirlos.

## Requirements _(mandatory)_

### Functional Requirements

**Gestión de partidas**

- **FR-001**: El presentador MUST poder crear una partida nueva, que nace con una estructura inicial editable (valores de fila, dos equipos y una categoría).
- **FR-002**: El presentador MUST poder editar, duplicar y borrar cualquier partida guardada; borrar exige confirmación explícita.
- **FR-003**: El sistema MUST listar las partidas guardadas con título, número de categorías y de equipos, y si tienen errores.
- **FR-004**: Duplicar MUST producir una copia independiente con título «{título} (copia)» e identificadores nuevos.
- **FR-005**: Los identificadores de partida, categoría y equipo MUST generarse automáticamente y no ser editables por el presentador.

**Formularios**

- **FR-006**: El editor MUST permitir editar el título, los valores de fila, los equipos (nombre, color, miembros opcionales), los ajustes (penalizar fallos, permitir robo, tiempo por defecto) y las categorías (nombre, modo equipo o individual).
- **FR-007**: Cada categoría MUST mostrar una casilla de pregunta por cada valor de fila, y el editor MUST mantener esa correspondencia al añadir, quitar o cambiar valores de fila.
- **FR-008**: Cada pregunta MUST ofrecer un selector de tipo (abierta, opciones, audio, vídeo, imagen, reto) y mostrar solo los campos propios del tipo elegido.
- **FR-009**: Las preguntas de opciones MUST permitir de 2 a 6 opciones y marcar exactamente una como correcta.
- **FR-010**: Las preguntas de audio y vídeo MUST permitir indicar el origen del medio (YouTube o archivo/URL) con inicio y fin; las de audio, además, pasos de revelado. Las de imagen, el origen de la imagen. Las de reto, el tipo de reto y el secreto.
- **FR-011**: Cambiar el tipo de una pregunta MUST conservar los campos comunes y descartar los del tipo anterior.
- **FR-012**: Los tipos audio, vídeo, imagen y reto MUST ser solo editables: sin reproducción ni dinámica de reto.

**Validación**

- **FR-013**: El editor MUST validar la partida tras cada cambio con la validación del motor, sin reglas de validez propias duplicadas en la interfaz.
- **FR-014**: Cada error MUST mostrarse en español junto al campo (o bloque) que indica su ruta, y el campo MUST quedar marcado como no válido de forma accesible y sin depender solo del color.
- **FR-015**: El editor MUST mostrar un resumen con el número de errores y enlaces que llevan al campo afectado.
- **FR-016**: Mientras la partida tenga errores, «Jugar» MUST estar deshabilitado, y esa condición se anuncia de forma accesible.
- **FR-017**: Los errores no MUST impedir guardar: una partida con errores se guarda como borrador.

**Persistencia, exportar e importar**

- **FR-018**: Los cambios MUST guardarse automáticamente como borradores en el navegador, con varias partidas, bajo una clave y una versión de formato propias, distintas de las de la partida en curso.
- **FR-019**: Si los datos guardados no se pueden leer o la versión es desconocida, el sistema MUST avisar sin perder en silencio las partidas legibles.
- **FR-020**: Si el guardado falla (almacenamiento lleno o bloqueado), el sistema MUST avisar y ofrecer exportar.
- **FR-021**: «Exportar» MUST descargar la partida seleccionada como un archivo JSON que cumple el esquema de partida (si tiene errores, se exporta tal cual y se avisa).
- **FR-022**: «Importar» MUST leer un archivo JSON, validarlo con el motor y, si es válido, añadirlo como partida nueva; si no, mostrar todos los errores y no añadir nada.
- **FR-023**: Si el identificador de lo importado ya existe, MUST añadirse como copia con identificador nuevo, sin sobrescribir, avisando.
- **FR-024**: La partida de ejemplo de la 002 MUST conservarse y poder importarse desde el editor como partida de muestra.

**Jugar**

- **FR-025**: «Jugar» desde el editor MUST abrir la pantalla de juego (`#/jugar`) con la partida elegida, que sustituye al ejemplo como origen de la partida.
- **FR-026**: Al pulsar «Jugar» con una partida distinta de la que hay en curso (con jugadas hechas y sin terminar), el sistema MUST pedir confirmación antes de sustituirla; si es la misma partida sin cambios, MUST reanudarla.
- **FR-027**: La pantalla de juego MUST seguir funcionando sin pasar por el editor mientras haya una partida en curso o una partida elegida.

**Interfaz**

- **FR-028**: Toda la interfaz del editor MUST estar en español, ser operable con teclado con foco visible, usar tipografía legible y alto contraste, y no depender solo del color para transmitir información.
- **FR-029**: El editor MUST ser accesible desde la portada y permitir volver a ella.

### Key Entities

- **Partida (borrador)**: una partida de la feature 001 (título, valores de fila, equipos, ajustes, categorías) que puede ser válida o no, más sus datos de gestión: fecha de creación y de última modificación.
- **Colección de borradores**: el conjunto de partidas guardadas en el navegador, con versión de formato propia y orden estable.
- **Equipo**: nombre, color y miembros opcionales.
- **Categoría**: nombre, modo (equipo/individual) y una pregunta por cada valor de fila.
- **Pregunta**: tipo y campos propios (ver FR-008 a FR-010) más tiempo opcional.
- **Error de validación**: mensaje en español, ubicación legible y ruta que lo asocia con un campo.
- **Partida de muestra**: la partida del ejemplo de la 002, importable.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Un presentador puede crear una partida mínima (2 equipos, 1 categoría, 2 valores de fila) y llegar a jugar su primera casilla en menos de 3 minutos, usando solo el editor.
- **SC-002**: El 100 % de los errores que detecta la validación de partidas se muestran en español junto a un campo o bloque identificable, sin ningún error «huérfano» que solo aparezca en un resumen.
- **SC-003**: Tras recargar la página, el 100 % de las partidas guardadas y sus últimos cambios siguen disponibles.
- **SC-004**: Una partida exportada e importada de nuevo queda idéntica a la original (mismo contenido) en el 100 % de los casos.
- **SC-005**: Es imposible iniciar el juego con una partida inválida desde el editor (0 casos).
- **SC-006**: Todo el flujo de crear, editar y jugar se puede completar solo con teclado.
- **SC-007**: Ninguna regla de validez de partidas se implementa fuera del motor de la 001.

## Assumptions

- Un único presentador en un único navegador; sin cuentas ni sincronización (constitución, principio VI).
- Los borradores usan el almacenamiento local del navegador con su propia clave y versión; la partida en curso de la 002 mantiene la suya.
- La partida en curso se conserva con una copia propia de la partida, de modo que editar o borrar el borrador no la afecta (decisión del plan).
- El número de categorías y de valores de fila no tiene un máximo propio; solo lo que imponga el motor. Se recomienda no pasar de lo que cabe en un tablero legible.
- Los valores de fila por defecto de una partida nueva son 100, 200 y 300.
- El orden de las partidas en la lista es el de última modificación, la más reciente primero.
- El editor no sube archivos: los medios se referencian por URL, YouTube o ruta relativa a `public/media/`.
- La partida de muestra es la del ejemplo de la 002; si se importa más de una vez, cada importación crea una copia.
- Una aclaración de la constitución (principio VI) sobre qué se guarda en `localStorage` se propone en el plan como enmienda PATCH.
- Fuera de alcance: bancos de preguntas (004), reproducción multimedia (005), dinámica de retos (006), subida de archivos, edición colaborativa y deshacer/rehacer dentro del editor.
