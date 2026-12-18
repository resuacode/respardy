# Feature Specification: Ventana de presentador

**Feature Branch**: `004-presenter-window`

**Created**: 2026-12-16

**Status**: Draft

**Input**: User description: "Ventana de presentador: una segunda ventana en #/presentador, sincronizada con la partida de #/jugar (que se proyecta al público), pensada para el portátil del presentador. Muestra en privado la pregunta abierta con su respuesta y la opción correcta, el equipo en turno, el estado del rebote/robo y el marcador, y permite marcar Acierto/Fallo, elegir equipo que roba y revelar la respuesta en la pantalla pública sin tocar la ventana proyectada."

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Juzgar con la respuesta a la vista, sin desvelarla (Priority: P1)

El presentador proyecta la partida (`#/jugar`) y, en su portátil, abre la ventana de presentador. Cuando se abre una pregunta, en su ventana ve el enunciado, la **respuesta correcta** (y cuál es la opción correcta en las de opciones múltiples), el equipo que responde y el marcador. Los equipos contestan de viva voz; el presentador compara con la solución que solo él ve y pulsa «Acierto» o «Fallo» desde su ventana. Si hay fallo y el robo está activo, elige desde su ventana el equipo que roba. Cuando quiere que todos vean la solución, pulsa «Revelar respuesta» y esta aparece en la pantalla proyectada.

**Why this priority**: Es el problema que motiva la feature: hoy el presentador no puede juzgar ni gestionar un rebote sin desvelar antes la respuesta a todos.

**Independent Test**: Con la partida abierta en una ventana y la del presentador en otra, abrir una casilla, comprobar que la respuesta solo está en la ventana del presentador, marcar «Fallo», elegir equipo que roba, marcar «Acierto» y ver el marcador actualizado en ambas.

**Acceptance Scenarios**:

1. **Given** una pregunta abierta, **When** el presentador mira su ventana, **Then** ve enunciado, respuesta, equipo que responde, temporizador y marcador, y la ventana proyectada no muestra la respuesta.
2. **Given** una pregunta de opciones múltiples abierta, **When** el presentador mira su ventana, **Then** la opción correcta está marcada de forma visible y no solo por color; en la ventana proyectada ninguna opción aparece como correcta.
3. **Given** una pregunta abierta, **When** el presentador pulsa «Acierto» en su ventana, **Then** la ventana proyectada actualiza marcador y turno igual que si se hubiera pulsado allí.
4. **Given** el robo activo, **When** el presentador pulsa «Fallo», **Then** su ventana ofrece los equipos candidatos a robar, y al elegir uno la partida sigue como en la 002.
5. **Given** una pregunta abierta, **When** el presentador pulsa «Revelar respuesta» en su ventana, **Then** la respuesta (y la opción correcta) aparece en la ventana proyectada y no antes.
6. **Given** que no hay pregunta abierta, **When** el presentador mira su ventana, **Then** ve el estado de la partida (turno y marcador) y ninguna respuesta.

---

### User Story 2 - Llevar toda la partida desde la ventana del presentador (Priority: P2)

El presentador no tiene que tocar la ventana proyectada para nada: desde la suya elige la casilla, salta la pregunta, deshace, pasa turno y ajusta puntos a mano, y ve el temporizador sincronizado. Desde la pantalla de juego hay un botón «Abrir ventana del presentador» que la abre en una ventana nueva.

**Why this priority**: Completa la experiencia (el presentador solo usa su portátil), pero el valor central ya lo da la US1.

**Independent Test**: Abrir la ventana del presentador, elegir una casilla desde ella, ver abrirse la pregunta en la proyectada, saltarla, deshacer y ajustar puntos; comprobar que ambas ventanas coinciden.

**Acceptance Scenarios**:

1. **Given** el tablero sin pregunta abierta, **When** el presentador elige una casilla en su ventana, **Then** se abre la pregunta en ambas ventanas; las casillas usadas están deshabilitadas.
2. **Given** una partida en curso, **When** el presentador usa «Deshacer», «Pasar turno», «Saltar» o el ajuste manual desde su ventana, **Then** el efecto es el mismo que en la pantalla de juego y ambas ventanas lo reflejan.
3. **Given** una pregunta abierta, **When** pasa el tiempo, **Then** el presentador ve el temporizador con el mismo valor que la ventana proyectada, con aviso explícito al agotarse y sin resolver la casilla.
4. **Given** la pantalla de juego, **When** el presentador pulsa «Abrir ventana del presentador», **Then** se abre `#/presentador` en una ventana nueva.

---

### User Story 3 - Ventanas que se cierran, recargan o duplican (Priority: P3)

El presentador puede cerrar o recargar cualquiera de las dos ventanas, o abrir una tercera por error, sin perder la partida ni desvelar respuestas.

**Why this priority**: Robustez ante imprevistos reales del aula; la feature funciona sin ella en el caso feliz.

**Independent Test**: Recargar cada ventana en mitad de una pregunta, cerrar y reabrir la del presentador, abrir una segunda pantalla de juego, y comprobar el comportamiento descrito.

**Acceptance Scenarios**:

1. **Given** la ventana del presentador abierta sin partida de juego abierta, **When** la mira, **Then** ve el aviso «No hay ninguna partida abierta en la pantalla de juego», con instrucciones, y ningún control de juego activo.
2. **Given** ambas ventanas, **When** se recarga la del presentador o se cierra y se reabre, **Then** recupera automáticamente el estado actual sin intervención.
3. **Given** ambas ventanas con una pregunta abierta, **When** se recarga la pantalla de juego, **Then** la partida se reanuda como en la 002, la pregunta sigue abierta, la respuesta vuelve a estar oculta en la proyectada y la ventana del presentador se reconecta sola.
4. **Given** una pantalla de juego ya abierta, **When** se abre `#/jugar` en otra ventana, **Then** la nueva muestra el aviso «La partida ya está abierta en otra ventana», no actúa sobre la partida y ofrece «Tomar el control» (que deja la anterior en modo aviso).
5. **Given** dos ventanas de presentador, **When** se actúa en una, **Then** ambas muestran el mismo estado y una acción ya no válida (por ejemplo, marcar dos veces) se ignora con un mensaje, sin corromper la partida.
6. **Given** la pantalla de juego cerrada, **When** el presentador intenta actuar, **Then** ve el aviso de desconexión y sus acciones no se pierden ni se aplican más tarde por sorpresa.

---

### Edge Cases

- Respuesta vacía o ausente en una pregunta (p. ej. de tipo reto o multimedia sin respuesta): el panel privado indica «Sin respuesta definida» y el secreto de un reto sigue sin mostrarse en la pantalla proyectada.
- Preguntas de audio, vídeo, imagen y reto: en la 004 se mostraban con marcador de posición; desde la 005 el audio, el vídeo y la imagen se reproducen (el reto tiene su dinámica desde la 006, con el secreto oculto tras «Ver secreto») y todas se puntúan igual desde la ventana del presentador.
- Partida terminada: ambas ventanas muestran la clasificación; la del presentador permite deshacer o empezar partida nueva.
- Cambio de partida desde el editor mientras la ventana del presentador está abierta: la ventana del presentador pasa a mostrar la partida nueva o el aviso de «no hay partida» sin quedarse con datos obsoletos (ni respuestas) de la anterior.
- Dos ventanas de presentador pulsan «Acierto» casi a la vez: solo se aplica una acción.
- El navegador no permite la comunicación entre ventanas: la ventana del presentador muestra un mensaje claro de que no puede sincronizarse y la pantalla de juego sigue funcionando sola.
- Las ventanas deben compartir navegador y perfil; en modo privado o navegadores distintos no se sincronizan y se informa.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: La aplicación DEBE ofrecer una ventana de presentador accesible en `#/presentador`, que muestra y controla la partida abierta en la pantalla de juego (`#/jugar`) de ese mismo navegador.
- **FR-002**: La ventana del presentador DEBE identificarse como privada de forma clara y permanente (por ejemplo, «Vista del presentador: no proyectar»).
- **FR-003**: Con una pregunta abierta, la ventana del presentador DEBE mostrar enunciado, opciones, respuesta, opción correcta en las de opciones múltiples (con indicación no basada solo en el color), responsable del turno (equipo y miembro si aplica), temporizador y estado del rebote/robo.
- **FR-004**: La ventana del presentador DEBE mostrar siempre el marcador con el equipo en turno resaltado, igual que la pantalla de juego.
- **FR-005**: La ventana del presentador DEBE permitir «Acierto», «Fallo», elegir el equipo que roba tras un fallo (cuando el robo esté activo) y «Revelar respuesta», con los mismos efectos que en la pantalla de juego.
- **FR-006**: «Revelar respuesta» DEBE mostrar la respuesta en la pantalla de juego; el estado «revelada» DEBE ser común a ambas ventanas, y también se puede revelar desde la pantalla de juego como hasta ahora.
- **FR-007**: La respuesta, la opción correcta y los secretos NO DEBEN mostrarse en la pantalla de juego (ni en ningún elemento visible o accesible de ella) antes de la acción explícita de revelar, independientemente de que la ventana del presentador esté abierta. Se mantiene el requisito FR-006 de la 002.
- **FR-008**: Los cambios hechos en cualquiera de las dos ventanas DEBEN reflejarse en la otra sin recargar y sin intervención del usuario, de forma perceptible como inmediata.
- **FR-009**: La ventana del presentador DEBE permitir elegir casilla, «Saltar», «Deshacer», «Pasar turno» y el ajuste manual de puntos, con las mismas reglas y mensajes en español que la 002.
- **FR-010**: La ventana del presentador DEBE mostrar el mismo tiempo restante que la pantalla de juego y avisar de forma explícita al agotarse, sin resolver la casilla.
- **FR-011**: La pantalla de juego DEBE incluir un botón «Abrir ventana del presentador» que abra `#/presentador` en una ventana nueva.
- **FR-012**: La pantalla de juego es la única fuente de verdad del estado de la partida; la ventana del presentador envía órdenes y la pantalla de juego las valida y aplica con las reglas del dominio. Las órdenes rechazadas se comunican al presentador con un mensaje en español.
- **FR-013**: Sin pantalla de juego abierta o conectada, la ventana del presentador DEBE mostrar un aviso con instrucciones («Abre la partida en #/jugar») y no DEBE permitir acciones; al abrirse la pantalla de juego, DEBE conectarse sola.
- **FR-014**: Al recargar o cerrar y reabrir la ventana del presentador, DEBE recuperar el estado actual automáticamente. Al recargar la pantalla de juego, la partida se reanuda según la 002 y la ventana del presentador se reconecta sola.
- **FR-015**: Si ya hay una pantalla de juego abierta, una segunda DEBE mostrar un aviso, no actuar sobre la partida y ofrecer «Tomar el control», que transfiere el control y deja a la anterior en modo aviso.
- **FR-016**: Puede haber varias ventanas de presentador a la vez; todas DEBEN mostrar el mismo estado y las acciones concurrentes no DEBEN corromper la partida (cada acción se valida contra el estado actual).
- **FR-017**: Si el navegador no puede sincronizar ventanas, la ventana del presentador DEBE indicarlo claramente y la pantalla de juego DEBE seguir funcionando de forma independiente.
- **FR-018**: Al cambiar de partida (por ejemplo, desde el editor), la ventana del presentador NO DEBE conservar datos ni respuestas de la partida anterior.
- **FR-019**: La interfaz DEBE estar en español, ser legible en un portátil, y ser operable por completo con teclado; los controles tienen nombre accesible.
- **FR-020**: Esta feature NO DEBE añadir almacenamiento persistente nuevo ni modificar las reglas del dominio; el estado «revelada» y el temporizador no se guardan al recargar (la respuesta vuelve a estar oculta).

### Key Entities

- **Pantalla de juego**: la ventana en `#/jugar`; tiene el control de la partida y es la fuente de verdad. Solo una puede tener el control a la vez.
- **Ventana de presentador**: vista privada y mando a distancia de la partida; no guarda estado propio.
- **Vista del presentador**: instantánea de la partida para el presentador: marcador, turno, pregunta abierta con su respuesta privada, estado «revelada», rebote/robo y tiempo restante.
- **Orden del presentador**: acción pedida desde la ventana del presentador (casilla, acierto, fallo, robo, revelar, saltar, deshacer, pasar turno, ajuste) que la pantalla de juego valida y aplica.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Con la ventana del presentador abierta, en el 100 % de las preguntas el presentador ve la respuesta correcta sin que esta aparezca en la pantalla proyectada antes de pulsar «Revelar respuesta».
- **SC-002**: Un presentador puede completar una ronda entera (elegir casilla, juzgar un fallo, gestionar el robo, juzgar el acierto y revelar) sin tocar la ventana proyectada.
- **SC-003**: Toda acción hecha en una ventana se ve reflejada en la otra en menos de 1 segundo.
- **SC-004**: Recargar o reabrir cualquiera de las ventanas en mitad de una pregunta no pierde ningún punto ni el estado de la casilla, y la ventana del presentador se reconecta sin pasos manuales en menos de 3 segundos.
- **SC-005**: Ninguna respuesta, opción correcta o secreto es visible en la pantalla de juego antes de la acción explícita de revelar, con la ventana del presentador abierta o cerrada, tras recargas y con ventanas duplicadas.
- **SC-006**: Con dos pantallas de juego abiertas, nunca hay dos que modifiquen la partida a la vez.
- **SC-007**: Todas las acciones de la ventana del presentador se pueden realizar solo con teclado.

## Assumptions

- Las dos ventanas están en el mismo navegador, perfil y origen, en el mismo equipo (por ejemplo, dos ventanas o un proyector como segundo monitor). No hay servidor ni comunicación en red entre dispositivos distintos.
- La separación de la respuesta es de presentación, no de seguridad: quien tenga acceso al navegador, a las herramientas de desarrollo o a los datos guardados de la partida podría verla. La partida en curso ya guarda su copia en el navegador desde la 002.
- La ventana de la pantalla de juego es la que se proyecta; el presentador decide qué ventana mover al proyector.
- No se añade almacenamiento persistente; si el plan lo requiriera, se enmendaría la constitución (principio VI) con `/speckit-constitution`.
- Fuera de alcance: dispositivos por equipo y autocorrección, multijugador en red, reproducción multimedia (005), dinámicas de reto (006) y bancos de preguntas. Los números de carpeta de las features son secuenciales, así que esta es la 004.
- La pantalla de juego (002) y el editor (003) siguen siendo la base: el estado «revelada» pasa a ser compartido, lo que exigirá adaptar el modal de la 002.
