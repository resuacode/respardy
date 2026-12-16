# Feature Specification: Motor de partida (Game Engine)

**Feature Branch**: `001-game-engine`

**Created**: 2026-12-16

**Status**: Draft

**Input**: User description: "Motor de partida (game engine) de Respardy, el dominio puro del juego tipo concurso. Una partida tiene un título, una lista de valores de fila (puntuaciones), categorías (columnas) y equipos. Cada categoría tiene un modo 'team' o 'individual' (rotando entre miembros). Una pregunta por cada valor de fila. Tipos de pregunta: abierta, con opciones, audio, vídeo, imagen y reto (imitación, dibujo o mímica, con secreto). Ajustes: penalizar fallos, permitir robo y tiempo por defecto. Estado: puntuaciones, casillas usadas, turno, casilla activa e historial. Acciones: seleccionar casilla, acierto, fallo, robo, saltar, pasar turno, ajuste manual y deshacer. Fin de partida con clasificación con empates. Validación con esquema versionado y errores comprensibles. Sin UI: solo dominio y tests unitarios."

## Contexto

Respardy es un juego de preguntas por equipos para el instituto y los cumpleaños. En esta feature se definen **las reglas del juego y la forma de los datos**: qué es una partida válida y cómo cambia el marcador con cada decisión del presentador. No tiene pantallas. Es la base que usarán el tablero (002), el editor (003), los bancos (004), la multimedia (005) y los retos (006). Su "usuario" es el presentador, a través de las pantallas futuras, y se verifica con pruebas automáticas.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Jugar una ronda básica y puntuar (Priority: P1)

El presentador inicia una partida con varios equipos. El equipo en turno elige una casilla (categoría × puntuación) y el presentador marca si ha acertado o fallado. El marcador se actualiza, la casilla queda usada y el turno pasa al siguiente equipo.

**Why this priority**: Es el núcleo del juego. Sin esto no hay partida posible y todo lo demás se apoya en ello.

**Independent Test**: Con una partida de 2 equipos y un tablero de 2×2, se encadenan selecciones con aciertos y fallos y se comprueban las puntuaciones, las casillas usadas y el turno tras cada paso.

**Acceptance Scenarios**:

1. **Given** una partida recién iniciada con los equipos A y B, **When** se consulta el estado, **Then** todas las puntuaciones son 0, no hay casillas usadas ni casilla activa y el turno es del primer equipo (A).
2. **Given** el turno de A y la casilla "Cine/200" libre, **When** se selecciona, **Then** esa casilla pasa a ser la activa y la responde A.
3. **Given** "Cine/200" activa y respondida por A, **When** se marca acierto, **Then** A suma 200, la casilla queda usada, deja de haber casilla activa y el turno pasa a B.
4. **Given** "Cine/200" activa, con la penalización desactivada y el robo desactivado, **When** se marca fallo, **Then** A no cambia su puntuación, la casilla queda usada y el turno pasa a B.
5. **Given** "Cine/200" activa y la penalización activada, **When** se marca fallo, **Then** A resta 200 (la puntuación puede ser negativa).
6. **Given** una casilla ya usada, **When** se intenta seleccionarla, **Then** la acción se rechaza con un motivo comprensible y el estado no cambia.
7. **Given** que ya hay una casilla activa, **When** se intenta seleccionar otra, **Then** la acción se rechaza y el estado no cambia.
8. **Given** el turno del último equipo de la lista, **When** su casilla se cierra, **Then** el turno vuelve al primer equipo.

---

### User Story 2 - Validar partidas y bancos antes de jugar (Priority: P1)

Al cargar una partida (creada en el editor, importada desde un archivo o sacada de un banco del repositorio), el sistema comprueba que está completa y bien formada. Si no lo está, la rechaza con una lista de errores en español que dicen qué falla y dónde.

**Why this priority**: Una partida mal formada rompería el juego delante del público. Además, los bancos del repositorio deben poder comprobarse automáticamente.

**Independent Test**: Se pasan partidas y bancos válidos e inválidos y se comprueba que los válidos se aceptan y que los inválidos devuelven errores con su ubicación (por ejemplo, "Categoría 2 «Música», pregunta de 300: faltan las opciones").

**Acceptance Scenarios**:

1. **Given** una partida completa y correcta, **When** se valida, **Then** se acepta.
2. **Given** una partida en la que a una categoría le falta la pregunta de algún valor de fila, **When** se valida, **Then** se rechaza indicando la categoría y el valor que falta.
3. **Given** una pregunta con opciones que no tiene exactamente una opción correcta o tiene menos de 2 opciones, **When** se valida, **Then** se rechaza indicando qué pregunta es.
4. **Given** un fragmento multimedia cuyo inicio no es anterior a su fin, **When** se valida, **Then** se rechaza.
5. **Given** un documento con una versión de esquema desconocida o sin versión, **When** se valida, **Then** se rechaza con un mensaje que menciona la versión.
6. **Given** una partida sin equipos, sin categorías o sin valores de fila, **When** se valida, **Then** se rechaza.
7. **Given** varios errores a la vez, **When** se valida, **Then** se informa de todos, no solo del primero.
8. **Given** un banco de preguntas (una colección de categorías con sus preguntas, sin equipos), **When** se valida, **Then** se aplican las mismas reglas de preguntas y fragmentos que en una partida.

---

### User Story 3 - Robo tras un fallo (Priority: P2)

Si el robo está activado y un equipo falla, el resto de equipos pueden intentar responder esa misma pregunta, uno detrás de otro, hasta que alguno acierte o lo hayan intentado todos.

**Why this priority**: Mantiene a todos los equipos atentos y es una regla muy pedida, pero el juego funciona sin ella.

**Independent Test**: Con 3 equipos y el robo activado, se marca un fallo, después un robo de otro equipo con su acierto o fallo, y se comprueba el reparto de puntos, cuándo se cierra la casilla y a quién le toca después.

**Acceptance Scenarios**:

1. **Given** el robo activado y la casilla activa fallada por A, **When** se consulta el estado, **Then** la casilla sigue activa, A figura como equipo que ya lo intentó y se puede robar.
2. **Given** ese estado, **When** B roba, **Then** B pasa a ser quien responde.
3. **Given** que B ha robado, **When** se marca acierto, **Then** B suma el valor de la casilla, la casilla se cierra y el turno pasa al equipo siguiente a A (el que tenía el turno), no al siguiente a B.
4. **Given** que B ha robado, **When** se marca fallo con la penalización activada, **Then** B resta el valor y la casilla sigue abierta a los equipos que aún no lo han intentado.
5. **Given** que todos los equipos han fallado, **When** se marca el último fallo, **Then** la casilla se cierra automáticamente sin más puntos y el turno avanza.
6. **Given** un equipo que ya intentó responder esa casilla, **When** intenta robar, **Then** la acción se rechaza.
7. **Given** el robo desactivado, **When** se intenta robar, **Then** la acción se rechaza.
8. **Given** que hay un robo pendiente y nadie quiere intentarlo, **When** el presentador salta la casilla, **Then** se cierra sin más puntos y el turno avanza.

---

### User Story 4 - Corregir errores: deshacer, ajustar y gestionar el turno (Priority: P2)

El presentador puede deshacer cualquier acción, incluso varias seguidas hasta el inicio, ajustar a mano la puntuación de un equipo (bonus, sanción o corrección), pasar el turno manualmente y saltar una casilla sin puntuar (por ejemplo, si falla un vídeo).

**Why this priority**: En vivo se cometen errores al pulsar. Sin una forma de corregirlos se pierde la confianza en el marcador.

**Independent Test**: Se aplica una secuencia de acciones, se deshace paso a paso y se comprueba que cada estado intermedio coincide con el anterior.

**Acceptance Scenarios**:

1. **Given** cualquier secuencia de acciones aceptadas, **When** se deshace N veces, **Then** el estado es idéntico al que había N acciones antes.
2. **Given** una partida recién iniciada, **When** se intenta deshacer, **Then** la acción se rechaza sin cambiar nada.
3. **Given** cualquier momento de la partida, **When** se ajusta en +50 o −100 la puntuación de un equipo, **Then** su puntuación cambia en esa cantidad y el ajuste queda en el historial (es deshacible).
4. **Given** que no hay casilla activa, **When** se pasa el turno manualmente, **Then** le toca al siguiente equipo. Con una casilla activa, la acción se rechaza.
5. **Given** una casilla activa, **When** se salta, **Then** se cierra sin cambiar ninguna puntuación y el turno avanza.
6. **Given** que una acción se rechaza, **When** se consulta el historial, **Then** no se ha añadido nada.

---

### User Story 5 - Categorías individuales con rotación de jugadores (Priority: P3)

En las categorías individuales (por ejemplo, una imitación), no responde todo el equipo sino un miembro concreto. El sistema indica qué miembro le toca, rotando dentro de cada equipo para que participen todos.

**Why this priority**: Enriquece las pruebas de imitación y dibujo y el juego en cumpleaños, pero no es imprescindible para jugar.

**Independent Test**: Con un equipo de 3 miembros, se juegan varias casillas de categorías individuales y se comprueba que el jugador designado va rotando y vuelve al primero.

**Acceptance Scenarios**:

1. **Given** el equipo A con los miembros [Ana, Bea, Carlos] y su turno, **When** se selecciona una casilla de categoría individual, **Then** el estado indica que responde Ana (de A).
2. **Given** que Ana respondió una casilla individual (acierto, fallo o salto), **When** A vuelve a jugar una casilla individual, **Then** responde Bea, y tras Carlos vuelve Ana.
3. **Given** las casillas de categorías por equipo, **When** se juegan, **Then** la rotación de miembros no avanza.
4. **Given** un equipo sin miembros definidos, **When** juega una categoría individual, **Then** responde el equipo sin jugador designado.
5. **Given** un robo en una categoría individual, **When** el equipo B roba, **Then** responde el miembro al que le toca en B, y la rotación de B avanza al cerrarse su intento.

---

### User Story 6 - Fin de partida y clasificación (Priority: P3)

Cuando todas las casillas están usadas, la partida termina. En cualquier momento se puede consultar la clasificación ordenada por puntos, y los equipos empatados comparten puesto.

**Why this priority**: Es necesario para cerrar la partida, aunque se apoya en todo lo anterior.

**Independent Test**: Se completan todas las casillas de un tablero pequeño y se comprueba el estado de "terminada" y la clasificación con distintas combinaciones de empates.

**Acceptance Scenarios**:

1. **Given** que queda una casilla libre, **When** se cierra, **Then** la partida pasa a "terminada" y ya no admite seleccionar casillas ni pasar turno (sí deshacer y ajustar puntuación).
2. **Given** las puntuaciones A=500, B=300, C=500 y D=100, **When** se consulta la clasificación, **Then** A y C comparten el 1.º puesto, B queda 3.º y D 4.º.
3. **Given** cualquier momento de la partida, **When** se consulta la clasificación, **Then** refleja las puntuaciones actuales.
4. **Given** una partida terminada, **When** se deshace la última acción, **Then** la partida vuelve a estar en curso.

---

### Edge Cases

- **Una sola persona o equipo** (práctica individual): la partida es válida, el turno siempre es suyo y el robo nunca es posible porque no hay otro equipo.
- **Puntuaciones negativas**: están permitidas con la penalización y los ajustes manuales.
- **Un ajuste manual de 0** se rechaza por no tener efecto.
- **Valores de fila repetidos o no positivos** (por ejemplo, 0 o −100): la partida se rechaza.
- **Una categoría con preguntas de más** (con un valor que no está en las filas): la partida se rechaza.
- **Nombres de equipo o categoría vacíos o duplicados**: se rechaza la partida.
- **Una acción que menciona una categoría, un valor o un equipo inexistentes**: se rechaza con un motivo comprensible.
- **Un robo sin fallo previo en la casilla activa**: se rechaza.
- **Marcar acierto o fallo sin casilla activa**: se rechaza.
- **Una partida terminada que se deshace hasta el inicio**: vuelve al estado inicial exacto.
- **Un tiempo por defecto o por pregunta igual a 0, negativo o no entero**: se rechaza.
- **Pasos de revelado de audio fuera del fragmento o no crecientes**: se rechaza.

## Requirements _(mandatory)_

### Functional Requirements

**Modelo de partida y preguntas**

- **FR-001**: Una partida MUST tener título, una lista ordenada de valores de fila (enteros positivos y distintos), al menos una categoría, al menos un equipo, unos ajustes y una versión de esquema.
- **FR-002**: Cada categoría MUST tener un nombre único dentro de la partida, un modo ("por equipo" o "individual") y exactamente una pregunta por cada valor de fila.
- **FR-003**: Todas las preguntas MUST tener enunciado y puntuación. Opcionalmente pueden tener una respuesta esperada (que se muestra solo al revelarla) y un tiempo límite propio en segundos.
- **FR-004**: El sistema MUST admitir estos tipos de pregunta:
  - **Abierta**: enunciado y respuesta.
  - **Con opciones**: de 2 a 6 opciones no vacías y exactamente una correcta.
  - **Audio**: un fragmento (vídeo de YouTube identificado por su código, o un archivo o URL) con segundo de inicio y de fin, y opcionalmente pasos de revelado progresivo (segundos crecientes dentro del fragmento).
  - **Vídeo**: un fragmento con la misma forma que el de audio.
  - **Imagen**: la referencia a una imagen.
  - **Reto**: de tipo imitación, dibujo o mímica, con un secreto (lo que hay que imitar, dibujar o representar) separado del enunciado público.
- **FR-005**: Cada equipo MUST tener un nombre único y un color, y MAY tener una lista ordenada de miembros.
- **FR-006**: Los ajustes MUST incluir: penalizar fallos (sí/no, por defecto no), permitir robo (sí/no, por defecto no) y un tiempo por defecto en segundos (entero positivo, por defecto 30).

**Validación**

- **FR-007**: El sistema MUST validar partidas y bancos de preguntas y devolver, o bien la partida o banco válido, o bien la lista completa de errores.
- **FR-008**: Cada error de validación MUST estar en español e identificar el elemento afectado de forma legible (categoría por posición y nombre, pregunta por su valor, equipo por posición y nombre).
- **FR-009**: Los documentos MUST incluir una versión de esquema. Las versiones desconocidas o ausentes MUST rechazarse con un mensaje que lo indique.
- **FR-010**: Un banco de preguntas MUST tener título, una descripción opcional y una o más categorías con sus preguntas. Se valida con las mismas reglas de pregunta y de fragmento, pero sin exigir equipos ni que las puntuaciones coincidan con unas filas concretas.

**Estado y reglas de juego**

- **FR-011**: Al iniciar una partida válida, el estado MUST ser: todas las puntuaciones a 0, ninguna casilla usada ni activa, el turno del primer equipo, el puntero de rotación de cada equipo en su primer miembro y el historial vacío.
- **FR-012**: Toda acción MUST producir un nuevo estado o un rechazo con un motivo comprensible. Una acción rechazada MUST NOT modificar el estado ni el historial.
- **FR-013**: **Seleccionar casilla**: solo se permite si la partida no ha terminado, la casilla existe, no está usada y no hay otra activa. Quien responde es el equipo en turno (y su miembro designado si la categoría es individual).
- **FR-014**: **Acierto**: el equipo que responde suma el valor de la casilla, la casilla se cierra y el turno pasa al equipo siguiente al que tenía el turno al seleccionarla.
- **FR-015**: **Fallo**: si la penalización está activada, el equipo que responde resta el valor. Si el robo está activado y quedan equipos que no lo han intentado, la casilla sigue activa a la espera de un robo; si no, la casilla se cierra y el turno avanza como en FR-014.
- **FR-016**: **Robar**: solo se permite con el robo activado, una casilla activa tras al menos un fallo y un equipo que aún no lo haya intentado en esa casilla. Ese equipo pasa a ser quien responde, y su acierto o fallo se resuelve como en FR-014 y FR-015.
- **FR-017**: **Saltar casilla**: con una casilla activa, la cierra sin cambiar puntuaciones y el turno avanza como en FR-014.
- **FR-018**: **Pasar turno**: solo sin casilla activa y con la partida en curso. Le toca al siguiente equipo en orden circular.
- **FR-019**: **Ajustar puntuación**: suma una cantidad entera distinta de 0 (positiva o negativa) a un equipo existente, en cualquier momento, incluso con la partida terminada.
- **FR-020**: **Deshacer**: revierte exactamente la última acción aceptada, sin límite de pasos hasta el estado inicial. Si no hay nada que deshacer, se rechaza.
- **FR-021**: En las categorías individuales, el miembro designado de cada equipo MUST rotar en orden circular, y su puntero MUST avanzar solo cuando ese equipo termina un intento (acierto, fallo o salto) en una casilla individual. Los equipos sin miembros responden sin jugador designado.
- **FR-022**: La partida MUST pasar a "terminada" cuando todas las casillas estén usadas. Una partida terminada solo admite ajustar puntuación y deshacer.
- **FR-023**: La clasificación MUST ordenar los equipos por puntuación descendente. Los empatados comparten puesto y el siguiente puesto salta tantas posiciones como equipos empatados (1, 1, 3), conservando el orden original de los equipos para desempatar la presentación.
- **FR-024**: El historial MUST registrar en orden cada acción aceptada, de forma que se pueda deshacer (FR-020) y, en el futuro, mostrar al presentador lo ocurrido.
- **FR-025**: Las reglas del juego MUST ser deterministas: la misma partida y la misma secuencia de acciones producen siempre el mismo estado.

### Key Entities

- **Partida**: título, valores de fila, categorías, equipos, ajustes y versión de esquema. Es la definición estática que se juega.
- **Categoría**: nombre, modo (por equipo o individual) y preguntas, una por valor de fila.
- **Pregunta**: enunciado, puntuación, respuesta opcional, tiempo opcional y datos propios de su tipo (abierta, opciones, audio, vídeo, imagen o reto).
- **Fragmento multimedia**: origen (vídeo de YouTube o archivo/URL), inicio, fin y pasos de revelado opcionales.
- **Equipo**: nombre, color y miembros opcionales.
- **Ajustes**: penalizar fallos, permitir robo y tiempo por defecto.
- **Banco de preguntas**: título, descripción y categorías con preguntas, reutilizable para crear partidas.
- **Estado de juego**: puntuaciones por equipo, casillas usadas, equipo en turno, casilla activa (con quién responde y qué equipos lo han intentado), punteros de rotación por equipo, si la partida ha terminado e historial.
- **Acción**: decisión del presentador (seleccionar, acierto, fallo, robar, saltar, pasar turno, ajustar o deshacer).
- **Clasificación**: lista de equipos con puesto (con empates) y puntuación.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: El 100 % de los escenarios de aceptación de esta spec están cubiertos por pruebas automáticas que pasan.
- **SC-002**: Al menos el 90 % de las reglas del juego y de la validación queda ejercitado por las pruebas (cobertura ≥ 90 %).
- **SC-003**: Una partida completa de 6 categorías × 5 filas con 4 equipos (30 casillas, con robos y deshacer) se puede simular de principio a fin, y su resultado coincide con la puntuación calculada a mano.
- **SC-004**: Cualquier secuencia de hasta 100 acciones seguida del mismo número de "deshacer" devuelve exactamente el estado inicial.
- **SC-005**: Ante una partida inválida, el 100 % de los errores identifican el elemento afectado sin necesidad de leer el archivo original, y se informa de todos los errores en una sola validación.
- **SC-006**: Aplicar cualquier acción resulta instantáneo para el presentador (por debajo de lo perceptible, menos de 50 ms) incluso con el historial de una partida completa.

## Assumptions

- **Turno tras un robo**: el turno avanza siempre desde el equipo que tenía el turno al seleccionar la casilla, no desde el que robó, para mantener el reparto equitativo de elecciones.
- **Orden de robo**: lo decide el presentador (quién levanta la mano primero). El sistema no impone un orden, solo impide que repita un equipo que ya lo intentó.
- **Penalización**: si está activada, resta el mismo valor que la casilla, tanto en el primer intento como en los robos.
- **Retos de dibujo o imitación**: se puntúan igual que el resto (acierto o fallo decidido por el presentador). Quién adivina dentro del equipo es cosa del juego presencial.
- **Puntuación de la pregunta**: coincide con el valor de fila de su casilla. En los bancos se usa como sugerencia al importar (feature 004).
- **Bancos**: comparten el formato de categorías y preguntas con las partidas, de modo que una categoría de banco se puede importar tal cual.
- **Primera versión de esquema**: es la 1. Las migraciones entre versiones quedan fuera de alcance hasta que exista una segunda versión.
- **Fuera de alcance de esta feature**: pantallas, temporizador en marcha, reproducción multimedia, guardado en el navegador y la importación desde bancos (features 002–006). El tiempo límite solo se almacena y valida.
- **Partidas desordenadas**: el orden de los equipos define el orden de turnos y el orden de las categorías define las columnas.
