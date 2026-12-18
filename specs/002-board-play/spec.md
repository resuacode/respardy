# Feature Specification: Pantalla de juego (tablero y partida)

**Feature Branch**: `002-board-play`

**Created**: 2026-12-16

**Status**: Draft

**Input**: User description: "Pantalla de juego para el presentador, pensada para proyector y pantalla completa: tablero con categorías en columnas y puntuaciones en filas; marcador con equipos y turno resaltado (y miembro en categorías individuales); modal de pregunta con enunciado, opciones y temporizador, y botones de revelar, acierto, fallo, robo y saltar; deshacer, pasar turno y ajuste manual de puntos siempre visibles; clasificación final con empates; audio, vídeo, imagen y reto solo con enunciado y marcador de posición; la partida se carga de un JSON de ejemplo y el estado en curso se guarda en el navegador."

## Contexto

Es la primera pantalla de Respardy: convierte las reglas de la feature 001 (motor de partida) en algo que el presentador maneja delante de la clase o de los invitados, desde un único dispositivo conectado a un proyector. No incluye editor (003), bancos (004), reproducción multimedia (005) ni retos (006). Hasta que exista el editor, la partida procede de un ejemplo incluido en el repositorio.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Jugar una casilla y puntuar (Priority: P1)

El presentador ve el tablero y el marcador. Elige una casilla del equipo en turno; se abre la pregunta con su temporizador. Lee el enunciado, revela la respuesta cuando quiere y marca acierto o fallo. La casilla queda deshabilitada, el marcador se actualiza y el turno pasa al siguiente equipo.

**Why this priority**: Es el bucle central del juego; con solo esto ya se puede celebrar una partida.

**Independent Test**: Cargar la partida de ejemplo, elegir una casilla, marcar acierto y comprobar que el equipo suma los puntos, la casilla queda deshabilitada y el turno es del siguiente equipo.

**Acceptance Scenarios**:

1. **Given** una partida recién cargada, **When** se muestra la pantalla, **Then** hay una columna por categoría, una fila por valor de puntuación, todos los equipos en el marcador con nombre, color y 0 puntos, y el primer equipo aparece resaltado como el que tiene el turno.
2. **Given** el tablero, **When** el presentador elige una casilla libre, **Then** se abre un modal con el enunciado, las opciones (si la pregunta las tiene) y un temporizador con el tiempo de la pregunta o, si no lo tiene, el de la partida.
3. **Given** la pregunta abierta, **When** aún no se ha revelado la respuesta, **Then** la respuesta no es visible; solo aparece tras pulsar "Revelar respuesta".
4. **Given** la pregunta abierta, **When** el presentador marca acierto, **Then** se cierra el modal, el equipo suma los puntos de la casilla, la casilla queda deshabilitada y el turno pasa al siguiente equipo.
5. **Given** la pregunta abierta, **When** el presentador marca fallo, **Then** se aplica la regla de la partida (restar o no puntos), la casilla queda deshabilitada y el turno avanza (o se ofrece el robo, ver historia 3).
6. **Given** una casilla usada, **When** el presentador intenta elegirla, **Then** no ocurre nada porque está deshabilitada.
7. **Given** el temporizador en marcha, **When** llega a cero, **Then** se indica claramente que el tiempo ha terminado, pero la decisión de acierto o fallo sigue siendo del presentador.

---

### User Story 2 - Corregir y controlar la partida (Priority: P1)

En todo momento el presentador dispone de "Deshacer", "Pasar turno" y un ajuste manual de puntos de cualquier equipo, para corregir errores o aplicar decisiones propias sin romper la partida.

**Why this priority**: Los errores de pulsación y las decisiones de última hora ocurren en cualquier partida real; sin esto el presentador no puede fiarse de la herramienta.

**Independent Test**: Marcar un acierto, pulsar "Deshacer" y comprobar que el marcador, la casilla y el turno vuelven al estado anterior; ajustar puntos a un equipo y comprobar el marcador.

**Acceptance Scenarios**:

1. **Given** cualquier momento de la partida (con o sin modal abierto), **When** se mira la pantalla, **Then** los controles de deshacer, pasar turno y ajuste de puntos están visibles.
2. **Given** que se ha marcado un acierto, **When** se pulsa "Deshacer", **Then** el marcador, las casillas usadas y el turno vuelven exactamente a como estaban antes.
3. **Given** que no hay nada que deshacer, **When** se mira "Deshacer", **Then** está deshabilitado.
4. **Given** el tablero sin casilla abierta, **When** se pulsa "Pasar turno", **Then** el resaltado pasa al siguiente equipo.
5. **Given** un equipo con 300 puntos, **When** el presentador ajusta −100, **Then** el marcador muestra 200.
6. **Given** un ajuste de 0 o no entero, **When** se intenta aplicar, **Then** se rechaza con un mensaje en español y el marcador no cambia.

---

### User Story 3 - Robo y saltar (Priority: P2)

Cuando la partida permite el robo y el equipo que responde falla, el presentador elige qué otro equipo roba la casilla, entre los candidatos válidos (los que aún no han fallado en ella). También puede saltar una pregunta sin puntuar a nadie.

**Why this priority**: Añade dinamismo, pero depende de que el bucle básico funcione y no todas las partidas lo activan.

**Independent Test**: Con el robo activado, fallar una casilla, elegir un equipo candidato, marcar acierto y comprobar que ese equipo suma los puntos.

**Acceptance Scenarios**:

1. **Given** una partida con robo desactivado, **When** se abre una pregunta, **Then** no hay opción de robo.
2. **Given** una partida con robo activado, **When** el presentador marca fallo, **Then** el modal sigue abierto y ofrece solo los equipos candidatos; al elegir uno, pasa a ser quien responde.
3. **Given** un robo en curso, **When** el presentador marca acierto, **Then** el equipo que roba suma los puntos y la casilla queda usada.
4. **Given** una pregunta abierta (o un robo pendiente), **When** el presentador pulsa "Saltar", **Then** la casilla queda usada sin que nadie puntúe y el modal se cierra.
5. **Given** que no quedan candidatos para robar, **When** el presentador marca fallo, **Then** la casilla se cierra sin ofrecer robo.

---

### User Story 4 - Marcador, turno y categorías individuales (Priority: P2)

El marcador muestra siempre a todos los equipos y destaca con claridad quién tiene el turno, sin depender solo del color. En las categorías individuales indica además a qué miembro del equipo le toca responder.

**Why this priority**: Es lo que permite al público seguir la partida desde lejos.

**Independent Test**: Elegir una casilla de una categoría individual y comprobar que el modal y el marcador indican el equipo y el miembro; repetir en la siguiente casilla de esa categoría y comprobar que el miembro cambia.

**Acceptance Scenarios**:

1. **Given** un equipo en turno, **When** se mira el marcador, **Then** ese equipo se distingue por más de un rasgo visual (por ejemplo, marca textual además de color y tamaño) y tiene un nombre accesible que lo indica.
2. **Given** una casilla de una categoría individual, **When** se abre la pregunta, **Then** se muestra el equipo y el miembro al que le toca.
3. **Given** una casilla de una categoría de equipo, **When** se abre la pregunta, **Then** solo se muestra el equipo.

---

### User Story 5 - Clasificación final (Priority: P2)

Al usarse todas las casillas, la partida termina y aparece una pantalla de clasificación con la posición, el nombre y los puntos de cada equipo, mostrando los empates con la misma posición.

**Why this priority**: Cierra la partida con el momento de celebración.

**Independent Test**: Jugar (o cargar un estado) hasta agotar las casillas y comprobar la clasificación, incluido un caso de empate.

**Acceptance Scenarios**:

1. **Given** la última casilla resuelta, **When** se cierra el modal, **Then** se muestra la clasificación ordenada de mayor a menor puntuación.
2. **Given** dos equipos con la misma puntuación máxima, **When** se muestra la clasificación, **Then** ambos tienen la posición 1 y el siguiente la 3.
3. **Given** la clasificación, **When** se pulsa "Deshacer", **Then** se vuelve a la partida con la última casilla restaurada.
4. **Given** la clasificación, **When** se pulsa "Nueva partida", **Then** se reinicia la partida de ejemplo desde cero.

---

### User Story 6 - Continuar tras recargar y preguntas con multimedia o reto (Priority: P3)

Si se recarga la página, la partida en curso se recupera tal cual (puntos, casillas usadas, turno, casilla abierta e historial). Las preguntas de audio, vídeo, imagen y reto se muestran con su enunciado y un marcador de posición que avisa de que el contenido aún no está disponible.

**Why this priority**: Evita perder una partida por un accidente y permite jugar con cualquier partida válida aunque la multimedia y los retos lleguen en features posteriores.

**Independent Test**: Puntuar una casilla, recargar y comprobar que el marcador y las casillas se conservan; abrir una pregunta de vídeo y comprobar el enunciado y el marcador de posición.

**Acceptance Scenarios**:

1. **Given** una partida con progreso, **When** se recarga la página, **Then** se recupera el mismo estado, incluida una casilla abierta si la había.
2. **Given** un estado guardado ilegible, de otra partida o incompatible, **When** se carga la página, **Then** se descarta, se empieza una partida nueva y se avisa al presentador.
3. **Given** una pregunta de audio, vídeo, imagen o reto, **When** se abre, **Then** se muestra el enunciado y un marcador de posición que indica que ese contenido llegará más adelante, y se puede puntuar igual que una pregunta abierta. _(Superado: la 005 reproduce audio, vídeo e imagen y la 006 dota de dinámica al reto; el marcador ya no existe.)_
4. **Given** una pregunta de reto con secreto, **When** se abre, **Then** el secreto no se muestra. _(Sigue vigente hasta revelar: desde la 006 el secreto se muestra tras «Revelar respuesta», que en un reto solo está disponible en el juicio.)_
5. **Given** que el JSON de ejemplo no es válido, **When** se carga la pantalla, **Then** se muestran los errores de validación en español en lugar del tablero.

---

### Edge Cases

- Una pregunta de opciones: las opciones se muestran desde el principio, pero cuál es la correcta solo se ve al revelar la respuesta.
- Cerrar el modal sin resolver la casilla no es posible salvo marcando acierto, fallo o saltar; no se quedan casillas "a medias".
- Si el tiempo termina con el modal abierto, el presentador puede seguir; el temporizador no puntúa ni cierra por sí solo.
- Recargar con una casilla abierta: el temporizador se reinicia con el tiempo completo de esa pregunta.
- Acción rechazada por el motor (por ejemplo, robo no disponible): se muestra el mensaje en español y el estado no cambia.
- Más equipos o categorías de los que caben: el tablero sigue legible sin desplazamiento en pantalla completa con hasta 8 categorías, 8 filas y 8 equipos.
- Un equipo sin miembros definidos en una categoría individual: se muestra solo el equipo.
- Puntuaciones negativas: se muestran con signo y legibles.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: La pantalla DEBE mostrar un tablero con las categorías como columnas (con su nombre) y los valores de puntuación como filas, con una casilla por cada combinación.
- **FR-002**: Las casillas usadas DEBEN verse y estar deshabilitadas, y no deben poder elegirse con ratón ni con teclado; el estado no puede depender solo del color.
- **FR-003**: DEBE haber un marcador con todos los equipos, con nombre, color y puntos, y el equipo en turno DEBE resaltarse con más de un rasgo visual y de forma accesible.
- **FR-004**: En una casilla de categoría individual, la pantalla DEBE indicar también el miembro al que le toca; en una de equipo, solo el equipo.
- **FR-005**: Al elegir una casilla, DEBE abrirse un modal con el enunciado, las opciones (si las hay) y un temporizador que usa el tiempo de la pregunta o, en su defecto, el de la partida.
- **FR-006**: La respuesta (y la opción correcta) NO DEBE mostrarse hasta que el presentador pulse "Revelar respuesta".
- **FR-007**: El modal DEBE ofrecer "Acierto", "Fallo" y "Saltar"; tras un fallo con robo posible, DEBE ofrecer elegir el equipo que roba entre los candidatos (el dominio solo permite robar tras un fallo).
- **FR-008**: El temporizador DEBE mostrar el tiempo restante de forma grande, indicar de forma explícita cuando se agota y NO DEBE resolver la casilla por sí mismo.
- **FR-009**: Los controles "Deshacer", "Pasar turno" y el ajuste manual de puntos DEBEN estar siempre visibles; "Deshacer" se deshabilita cuando no hay nada que deshacer.
- **FR-010**: El ajuste manual DEBE permitir sumar o restar una cantidad entera a cualquier equipo y rechazar cantidades no válidas con un mensaje en español.
- **FR-011**: Cuando la partida termina, DEBE mostrarse una clasificación con posición, nombre y puntos, con los empates en la misma posición; desde ella se puede deshacer o empezar una partida nueva.
- **FR-012**: Las preguntas de audio, vídeo, imagen y reto DEBEN mostrarse con su enunciado y un marcador de posición, sin reproducción ni dinámica de reto, y DEBEN poder puntuarse con los mismos botones; el secreto de un reto NO DEBE mostrarse. _(Actualizado por la 005 y la 006: audio, vídeo, imagen y reto ya tienen su dinámica; el secreto se muestra solo al revelar.)_
- **FR-013**: Todas las reglas (turnos, puntuación, robo, deshacer, fin de partida, clasificación, miembro que responde) DEBEN obtenerse del dominio de la feature 001; la pantalla no puede reimplementarlas.
- **FR-014**: Si el dominio rechaza una acción, la pantalla DEBE mostrar su mensaje y mantener el estado.
- **FR-015**: La partida se DEBE cargar de un JSON de ejemplo incluido en el repositorio y validarlo antes de mostrarla; si es inválido, DEBE mostrar los errores de validación en español.
- **FR-016**: El estado de la partida en curso DEBE guardarse en el navegador tras cada cambio y recuperarse al recargar; un estado ilegible o que no corresponda a la partida cargada DEBE descartarse avisando al presentador.
- **FR-017**: La interfaz DEBE estar en español, usar tipografía grande y alto contraste, ser operable con teclado con foco visible y ser legible en proyector y en pantalla completa; el modal DEBE atrapar el foco y cerrarse solo al resolver la casilla.
- **FR-018**: Los controles interactivos DEBEN exponer nombres accesibles para poder localizarlos por rol o texto.

### Key Entities

- **Partida cargada**: la definición validada de la partida (título, valores, categorías, equipos y ajustes) que se juega.
- **Estado de partida en curso**: puntos de cada equipo, casillas usadas, turno, casilla abierta e historial, definido por la feature 001.
- **Casilla**: cruce de categoría y valor; libre, activa o usada.
- **Equipo y miembro**: quien puntúa y, en categorías individuales, quien responde.
- **Partida guardada**: copia del estado en curso en el navegador, asociada a la partida a la que pertenece.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: El presentador completa el ciclo "elegir casilla → revelar → acierto" en menos de 10 segundos y con no más de 4 interacciones.
- **SC-002**: Tras recargar la página en cualquier momento, el 100 % del progreso (puntos, casillas usadas, turno, casilla abierta e historial) se conserva.
- **SC-003**: Deshacer devuelve la pantalla exactamente al estado anterior en el 100 % de las acciones deshacibles.
- **SC-004**: El tablero completo y el marcador caben sin desplazamiento en una pantalla de 1920×1080 con hasta 8 categorías, 8 filas y 8 equipos.
- **SC-005**: Un observador a 5 metros distingue qué equipo tiene el turno y la puntuación de cada equipo sin ayuda.
- **SC-006**: Toda la funcionalidad se maneja solo con teclado.
- **SC-007**: Ninguna respuesta ni secreto es visible antes de la acción explícita de revelar.
- **SC-008**: Un flujo de extremo a extremo (cargar, jugar una casilla, comprobar el marcador) se verifica automáticamente y pasa en el CI.

## Assumptions

- El presentador usa un único dispositivo con navegador moderno y teclado o ratón; no hay vista para jugadores.
- La partida de ejemplo del repositorio es la única fuente de partidas en esta feature; elegir o importar otras llega con el editor (003).
- Se guarda una sola partida en curso; al terminar, "Nueva partida" la reinicia con la de ejemplo.
- El temporizador es informativo, no tiene pausa ni sonido en esta feature.
- La constitución limita la persistencia local a borradores de partidas; guardar el estado en curso en el navegador es una excepción pedida expresamente para esta feature y se documenta en su plan.
- Dependencias: feature 001 (dominio y esquema de partida). Fuera de alcance: editor (003), bancos (004), multimedia (005), retos (006), sonido, modo multijugador remoto.
