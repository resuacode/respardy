# Feature Specification: Dinámicas de reto

**Feature Branch**: `006-challenges`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User description: "Dinámicas de reto para las preguntas de tipo reto (imitación, dibujo y mímica): el secreto lo ve solo quien actúa, nunca la pantalla proyectada antes de revelar; flujo de preparación, ver el secreto en privado, empezar, temporizador propio, juicio del presentador (acierto/fallo, robo) y revelado; pizarra en pantalla para el dibujo si se justifica; el presentador lo dirige desde su ventana."

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Dirigir un reto de principio a fin (Priority: P1)

El presentador abre una casilla de reto. En la pantalla proyectada aparece el enunciado, el tipo de reto («Imitación», «Dibujo» o «Mímica») con su regla en una línea («Mímica: representa sin hablar; tu equipo adivina»), quién actúa y un botón «Empezar» (el tiempo aún no corre). En la ventana del presentador ve las mismas fases y los controles. Pulsa «Ver secreto» y se lo muestra a quien actúa; pulsa «Empezar» y corre el temporizador propio del reto. Cuando el tiempo se agota (o el presentador pulsa «Terminar ya») pasa al juicio: el presentador marca «Acierto» o «Fallo» (con robo si está activo) y puede «Revelar respuesta», con lo que el secreto aparece por fin en la pantalla proyectada.

**Why this priority**: Es el hueco que motiva la feature: hoy las preguntas de reto solo muestran «Reto disponible próximamente» y no se pueden jugar.

**Independent Test**: Abrir una casilla de reto de imitación, pulsar «Empezar», dejar agotar un tiempo corto, marcar «Acierto» y comprobar que se suman los puntos al equipo que actúa y que el secreto solo se ve en la pantalla proyectada tras «Revelar respuesta».

**Acceptance Scenarios**:

1. **Given** una casilla de reto recién abierta, **When** aparece en la pantalla de juego, **Then** se ven el enunciado, el tipo con su regla, quién actúa, el tiempo disponible sin correr y el botón «Empezar»; no hay secreto.
2. **Given** la fase de preparación, **When** se pulsa «Empezar» (en cualquiera de las dos ventanas), **Then** la fase pasa a «En marcha» en ambas y el temporizador del reto empieza a contar desde su duración (la propia de la pregunta o la de la partida).
3. **Given** un reto en marcha, **When** el tiempo llega a cero, **Then** se avisa como en la 002 y la fase pasa sola a «Juicio»; la actuación no se interrumpe de forma brusca (el aviso es visible y audible solo si ya lo era en la 002).
4. **Given** un reto en marcha, **When** el presentador pulsa «Terminar ya», **Then** pasa a «Juicio» sin esperar al final del tiempo.
5. **Given** la fase de juicio, **When** el presentador pulsa «Acierto», **Then** se aplican los puntos al equipo que actúa con las reglas de siempre y la casilla se resuelve; con «Fallo» se aplican las reglas de siempre (penalización si la hay, y robo si está activo).
6. **Given** que el robo está activo y se marca «Fallo», **When** la partida espera al equipo que roba, **Then** el equipo que roba intenta el mismo reto (adivinar o imitar) y el presentador lo juzga directamente, sin repetir el temporizador ni pasar por la preparación.
7. **Given** un reto en cualquier fase, **When** el presentador pulsa «Saltar», **Then** la casilla se salta como en el resto de preguntas y la fase del reto se descarta.
8. **Given** las fases de preparación y en marcha, **When** se mira la pantalla de juego, **Then** «Acierto» y «Fallo» no están disponibles (solo desde el juicio), para evitar juzgar sin que se haya actuado.

---

### User Story 2 - El secreto lo ve solo quien actúa (Priority: P1)

El secreto nunca aparece en la pantalla proyectada ni en nada que ella exponga (texto, nombres accesibles, atributos) antes de «Revelar respuesta». El presentador lo ve en su ventana tras una acción explícita («Ver secreto»), que se puede deshacer con «Ocultar secreto». Esa decisión es local de su ventana: la pantalla de juego no sabe si el secreto se está viendo. El presentador se lo enseña a quien actúa (su portátil, no el proyector) o se lo dice al oído. El secreto vuelve oculto al cambiar de pregunta o al recargar la ventana.

**Why this priority**: Mantiene la regla central de las features 002, 004 y 005 (nada de secretos por accidente), y en un reto el secreto es lo único que no puede filtrarse.

**Independent Test**: Abrir un reto con un secreto reconocible, con la ventana del presentador abierta y cerrada, y comprobar que su texto no aparece en la pantalla de juego (visible ni accesible) hasta «Revelar respuesta»; en la ventana del presentador aparece solo tras «Ver secreto».

**Acceptance Scenarios**:

1. **Given** un reto abierto sin revelar, **When** se inspecciona la pantalla de juego en cualquier fase, **Then** el secreto no aparece en ningún texto visible ni accesible, con la ventana del presentador abierta o cerrada.
2. **Given** la ventana del presentador con un reto abierto, **When** se carga, **Then** el secreto está oculto y hay un botón «Ver secreto» con una advertencia («Asegúrate de que la ventana no se proyecta»).
3. **Given** el secreto visible en la ventana del presentador, **When** se pulsa «Ocultar secreto», cambia la pregunta o se recarga la ventana, **Then** vuelve a estar oculto.
4. **Given** el secreto visible en la ventana del presentador, **When** se mira la pantalla de juego, **Then** no ha cambiado nada en ella (el secreto se muestra y oculta sin tocar el estado compartido ni la puntuación).
5. **Given** un reto abierto y sin ventana de presentador conectada, **When** se mira la pantalla de juego, **Then** se indica que hay que abrir la ventana del presentador para ver el secreto, y no hay otra forma de verlo antes de revelar.
6. **Given** un reto abierto, **When** el presentador pulsa «Revelar respuesta», **Then** el secreto aparece en la pantalla proyectada en tamaño grande, junto a la respuesta si la hay, como en las demás preguntas.
7. **Given** un reto en preparación o en marcha, **When** se mira «Revelar respuesta», **Then** solo está disponible desde el juicio, para no desvelar el secreto durante la actuación.

---

### User Story 3 - Quién actúa: individual o por equipo (Priority: P1)

En una categoría individual actúa el miembro del turno, que ya aparece como «Responde: Nombre (Equipo)»; en una categoría colectiva actúa el equipo y el presentador puede, opcionalmente, indicar qué miembro actúa eligiéndolo de la lista del equipo. Quien actúa se muestra en ambas ventanas en la preparación y durante todo el reto.

**Why this priority**: Es la preparación que pide el flujo; sin saber quién actúa no se puede dar el secreto a la persona adecuada.

**Independent Test**: Abrir un reto en una categoría individual y comprobar que se anuncia el miembro del turno; abrir otro en una colectiva, elegir un miembro y comprobar que se muestra en ambas ventanas.

**Acceptance Scenarios**:

1. **Given** una casilla de reto de una categoría individual, **When** se abre, **Then** se muestra «Actúa: Nombre (Equipo)» con el miembro del turno, sin que el presentador tenga que elegir.
2. **Given** una casilla de reto de una categoría colectiva con equipo que tiene miembros, **When** se abre, **Then** se muestra «Actúa: Equipo» y el presentador puede elegir un miembro de una lista; la elección se ve en ambas ventanas.
3. **Given** un equipo sin miembros definidos, **When** se abre un reto colectivo, **Then** se muestra solo el equipo, sin selector.
4. **Given** una elección de quien actúa, **When** cambia la pregunta o se recarga la pantalla de juego, **Then** se olvida (efímera); no se guarda nada nuevo.
5. **Given** la fase «En marcha» o «Juicio», **When** se mira la ventana del presentador, **Then** ya no se puede cambiar quién actúa.

---

### User Story 4 - Dibujo y mímica: el equipo adivina (Priority: P2)

En «Dibujo» y «Mímica», un miembro actúa y su equipo adivina. La pantalla lo deja claro («Tu equipo adivina»), el enunciado no desvela el secreto y, al juzgar, «Acierto» significa que el equipo ha adivinado. En «Imitación» actúa el equipo (o el miembro) y el presentador valora la imitación, sin adivinanza. Cada tipo muestra su regla («Dibujo: sin hablar ni escribir letras o números», «Mímica: sin hablar», «Imitación: sonido, voz o personaje»).

**Why this priority**: Diferencia los tres tipos sin duplicar el flujo; el flujo común de la US1 ya es jugable.

**Independent Test**: Abrir un reto de cada tipo y comprobar que la regla mostrada coincide y que el flujo de la US1 funciona igual en los tres.

**Acceptance Scenarios**:

1. **Given** un reto de cada tipo, **When** se abre, **Then** se muestra una etiqueta de tipo y su regla en español, distinta en cada uno, y sin el secreto.
2. **Given** un reto de dibujo o mímica, **When** se juzga, **Then** «Acierto» y «Fallo» actúan exactamente igual que en el resto de preguntas, sin reglas especiales de puntuación.
3. **Given** el reto de dibujo en la fase de juicio con robo activo, **When** espera al equipo que roba, **Then** el dibujo sigue visible en la pantalla para que los rivales adivinen.

---

### User Story 5 - Pizarra en pantalla para el dibujo (Priority: P2)

En un reto de dibujo, la pantalla proyectada ofrece una pizarra: un área grande donde dibujar con ratón, dedo o lápiz, con «Deshacer trazo» (último trazo) y «Borrar todo». La pizarra se puede usar durante la fase «En marcha» (y queda visible, congelada, en el juicio). Quien actúa dibuja en la propia pantalla proyectada (ratón, pantalla táctil o pizarra digital); no hace falta nada en la ventana del presentador. Se decide incluir la pizarra porque con solo papel físico el público no vería el dibujo en el proyector y el presentador no podría juzgarlo a distancia, y se construye con lo mínimo que ofrece el navegador, sin dependencias nuevas.

**Why this priority**: Sin pizarra el dibujo sería una mímica con lápiz que el público no ve; pero el flujo base es jugable sin ella (se puede dibujar en papel o en una pizarra del aula).

**Independent Test**: Abrir un reto de dibujo, pulsar «Empezar», trazar con ratón, deshacer, borrar, comprobar que los trazos aparecen y desaparecen, y que no se puede dibujar antes de empezar ni tras terminar.

**Acceptance Scenarios**:

1. **Given** un reto de dibujo en preparación, **When** se mira la pantalla de juego, **Then** la pizarra se muestra deshabilitada y vacía, y no se puede dibujar.
2. **Given** un reto de dibujo en marcha, **When** se arrastra el puntero (ratón, dedo o lápiz) sobre la pizarra, **Then** se dibuja un trazo que sigue al puntero sin retraso apreciable.
3. **Given** uno o más trazos, **When** se pulsa «Deshacer trazo», **Then** desaparece el último trazo; con «Borrar todo» desaparecen todos.
4. **Given** el juicio, **When** se mira la pizarra, **Then** el dibujo sigue visible pero ya no se puede dibujar ni modificar.
5. **Given** la pizarra, **When** se usa solo el teclado, **Then** «Deshacer trazo» y «Borrar todo» se alcanzan con el tabulador, tienen foco visible y nombre accesible; el trazo en sí requiere un puntero, y la pantalla indica que, sin puntero, se puede dibujar en papel.
6. **Given** que cambia la pregunta, se salta, se resuelve o se recarga la pantalla de juego, **When** se abre el siguiente reto de dibujo, **Then** la pizarra empieza vacía.
7. **Given** una pantalla táctil, **When** se dibuja con el dedo, **Then** la página no se desplaza ni hace zoom durante el trazo.
8. **Given** una pizarra con trazos, **When** se mira el estado compartido con la ventana del presentador, **Then** el dibujo no forma parte de él: el presentador lo ve en la pantalla proyectada, no en su ventana.

---

### User Story 6 - Controlar el reto desde la ventana del presentador y con teclado (Priority: P2)

Las acciones «Empezar», «Terminar ya», «Acierto», «Fallo», «Revelar respuesta», «Saltar» y la elección de quien actúa se pueden hacer desde la ventana del presentador y desde la pantalla de juego, con los mismos efectos, y todas se pueden hacer solo con teclado. La ventana del presentador muestra la fase actual y el tiempo restante. Las órdenes obsoletas (por un cambio de pregunta o de estado) se descartan con un mensaje en español.

**Why this priority**: El presentador debe gestionar el reto sin tocar la pantalla proyectada (salvo quien dibuja en ella), como con las demás preguntas.

**Independent Test**: Con las dos ventanas abiertas, completar un reto solo desde la ventana del presentador y comprobar que la pantalla proyectada refleja cada fase.

**Acceptance Scenarios**:

1. **Given** las dos ventanas conectadas y un reto abierto, **When** el presentador pulsa «Empezar» en su ventana, **Then** la pantalla proyectada pasa a «En marcha» y corre el temporizador en ambas en menos de 1 segundo.
2. **Given** dos órdenes casi simultáneas de distintas ventanas (p. ej. «Empezar» en las dos), **When** llegan, **Then** el resultado es el mismo que con una sola, y la segunda no corrompe la fase.
3. **Given** una orden de fase enviada antes de que cambiase la pregunta, **When** llega a la pantalla de juego, **Then** se descarta con mensaje en español sin afectar a la pregunta actual.
4. **Given** la ventana del presentador sin pantalla de juego conectada, **When** la mira, **Then** no aparecen controles de reto y se ve el aviso de desconexión de la 004.
5. **Given** cualquier fase, **When** se usa solo el teclado, **Then** todos los controles se alcanzan con el tabulador, con foco visible y nombre accesible en español.
6. **Given** que se recarga la ventana del presentador a mitad de un reto, **When** se reconecta, **Then** ve la fase y el tiempo actuales sin intervenir, con el secreto oculto.

---

### Edge Cases

- Recarga de la pantalla de juego en mitad de un reto: la casilla sigue abierta, el reto vuelve a «Preparación» (se pierden fase, tiempo corrido, quien actúa elegido y pizarra), y la respuesta vuelve a estar oculta; no se guarda nada nuevo.
- «Deshacer» de la partida (acción de la 001) durante un reto o tras resolverlo: se descarta la fase del reto y, si la casilla vuelve a abrirse, el reto empieza de nuevo en preparación.
- Se agota el tiempo a la vez que el presentador pulsa «Terminar ya» o «Acierto»: el estado final es coherente en ambas ventanas, sin dar dos veces los puntos.
- Se pulsa «Empezar» en un reto ya en marcha o en juicio: se ignora sin error visible.
- «Revelar respuesta» más de una vez: es idempotente, como hoy.
- Una pregunta de reto sin respuesta (`answer`) definida: al revelar se muestra solo el secreto.
- Secreto muy largo: se muestra a tamaño legible con ajuste de línea, en la ventana del presentador y, al revelar, en la proyectada.
- Un reto con tiempo propio (`timeLimit`) más corto o más largo que el de la partida: el temporizador del reto usa el de la pregunta si existe, y si no el de la partida.
- Ventana de presentador cerrada o desconectada durante la actuación: el reto continúa y la pantalla de juego sigue ofreciendo «Terminar ya», «Acierto», «Fallo», «Revelar respuesta» y «Saltar».
- Dos pantallas de juego: solo la que tiene el control actúa, como en la 004; la otra ve el aviso.
- Una pregunta de reto en una partida con un equipo sin miembros en categoría individual: se aplica lo que ya hace el motor (el equipo responde sin miembro); el reto se anuncia solo con el equipo.
- Pointer events cancelados (cambio de ventana, gesto del sistema) a mitad de un trazo: el trazo parcial se conserva y no queda el puntero «pegado».
- Pizarra con ventana de tamaño distinto al redimensionar: los trazos se conservan proporcionalmente y la pizarra no se rompe.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Las preguntas de tipo reto (imitación, dibujo, mímica) DEBEN jugarse en la pantalla de juego con un flujo de fases «Preparación» → «En marcha» → «Juicio», sustituyendo al marcador «Reto disponible próximamente».
- **FR-002**: La pantalla de juego DEBE mostrar, en cualquier fase, el enunciado, la etiqueta del tipo con su regla, quién actúa, la fase actual y el tiempo, sin el secreto.
- **FR-003**: El secreto NO DEBE aparecer en ningún texto visible ni accesible (nombres, etiquetas, descripciones, atributos) de la pantalla de juego ni en nada que esta publique en el estado compartido hacia la ventana del presentador distinto de la partida ya compartida por la 004, antes de «Revelar respuesta».
- **FR-004**: La ventana del presentador DEBE mostrar el secreto solo tras una acción explícita («Ver secreto»), poder ocultarlo («Ocultar secreto»), y volver a ocultarlo al cambiar de pregunta y al recargar. Mostrar u ocultar el secreto NO DEBE enviar nada a la pantalla de juego ni cambiar el estado compartido.
- **FR-005**: La ventana del presentador DEBE advertir, junto a «Ver secreto», que la ventana no debe estar proyectada.
- **FR-006**: Sin ventana de presentador conectada, la pantalla de juego NO DEBE ofrecer ninguna vía para ver el secreto antes de revelar y DEBE indicar que hay que abrir la ventana del presentador.
- **FR-007**: «Revelar respuesta» DEBE estar disponible solo desde el juicio en las preguntas de reto, y al revelar la pantalla de juego DEBE mostrar el secreto a gran tamaño, además de la respuesta si existe.
- **FR-008**: Quien actúa DEBE ser, en categorías individuales, el miembro del turno que ya determina el motor, y en las colectivas el equipo que responde, con la posibilidad de elegir un miembro de la lista del equipo, si la hay. La elección es efímera y se ve en ambas ventanas; solo se puede cambiar en «Preparación».
- **FR-009**: El temporizador del reto DEBE empezar al pulsar «Empezar» (no al abrir la casilla), usar la duración de la pregunta o, si no la tiene, la de la partida, y terminar pasando automáticamente a «Juicio» al llegar a cero, con el mismo aviso que ya existe en la 002.
- **FR-010**: «Terminar ya» DEBE llevar un reto en marcha a «Juicio» sin esperar al final del tiempo.
- **FR-011**: «Acierto» y «Fallo» DEBEN estar disponibles en un reto solo en la fase «Juicio», y su efecto (puntos, penalización, robo, resolución de la casilla) DEBE ser el de las demás preguntas, sin reglas nuevas en el motor del juego.
- **FR-012**: Con el robo activo, tras un fallo, el intento del equipo que roba DEBE juzgarlo el presentador directamente, sin repetir preparación ni temporizador, y en «Dibujo» DEBE seguir visible el dibujo.
- **FR-013**: «Saltar» DEBE estar disponible en cualquier fase y descartar la fase del reto.
- **FR-014**: La fase del reto, el tiempo restante y quien actúa DEBEN formar parte de lo que la pantalla de juego comparte con las ventanas de presentador, que DEBEN verlos cambiar sin recargar y de forma perceptible como inmediata. No se guardan.
- **FR-015**: Las órdenes del presentador sobre el reto («Empezar», «Terminar ya», elección de quien actúa) DEBEN ejecutarse en la pantalla de juego, que es la única fuente de verdad; DEBEN llevar la revisión del estado para descartar las obsoletas, y las rechazadas DEBEN comunicarse con un mensaje en español. Las órdenes de acierto, fallo, robo, revelar y saltar reutilizan las existentes de la 004.
- **FR-016**: Los cambios de fase del reto NO DEBEN subir la revisión del estado de la partida (son efímeros, como la reproducción de la 005); lo hacen solo las acciones del motor que ya lo hacen.
- **FR-017**: Al cambiar la pregunta abierta (abrir otra, saltar, resolver, deshacer, terminar o cambiar de partida), la fase del reto, quien actúa elegido y la pizarra DEBEN reiniciarse, y las órdenes anteriores no DEBEN afectar a la pregunta nueva.
- **FR-018**: En el reto de dibujo, la pantalla de juego DEBE ofrecer una pizarra con trazo continuo con ratón, dedo o lápiz, «Deshacer trazo» (último trazo) y «Borrar todo»; solo se puede dibujar en «En marcha»; en «Juicio» queda visible y bloqueada.
- **FR-019**: El contenido de la pizarra NO DEBE enviarse a otras ventanas ni guardarse; se descarta al cambiar de pregunta o recargar. En pantallas táctiles el trazo NO DEBE desplazar ni ampliar la página.
- **FR-020**: Los controles de la pizarra DEBEN ser operables con teclado, con foco visible y nombre accesible, y la pantalla DEBE indicar que sin puntero se puede dibujar en papel.
- **FR-021**: Esta feature NO DEBE añadir almacenamiento persistente nuevo, ni cambiar el formato de las partidas guardadas o de los bancos, ni añadir dependencias de ejecución nuevas, y el dominio (`src/domain/`) NO DEBE cambiar salvo que el plan lo justifique (quién actúa ya lo determina el motor).
- **FR-022**: La interfaz DEBE estar en español, ser legible en proyector (controles grandes, alto contraste, nada esencial solo por el color) y operable por completo con teclado, con foco visible.
- **FR-023**: Los contratos de las features 004 y 005 y el contrato de interfaz de la 002 (textos del marcador del reto) DEBEN actualizarse para reflejar los cambios al protocolo y la interfaz.
- **FR-024**: Las pruebas automáticas DEBEN cubrir el reto completo de cada tipo, la privacidad del secreto y la pizarra, sin depender de internet.

### Key Entities

- **Pregunta de reto**: pregunta de tipo reto de una partida ya existente, con su tipo (imitación, dibujo o mímica), su secreto, su tiempo opcional y su respuesta opcional. No cambia.
- **Fase del reto**: situación efímera del reto de la pregunta abierta: «Preparación», «En marcha» o «Juicio», más el tiempo restante y quien actúa elegido. Se comparte entre ventanas; no se guarda.
- **Quien actúa**: equipo y, si procede, miembro que actúa en el reto: el del turno en categorías individuales o el elegido en las colectivas.
- **Secreto**: texto que solo ve quien actúa; el presentador lo muestra bajo demanda en su ventana y la pantalla proyectada solo lo muestra al revelar.
- **Pizarra**: lienzo de la pantalla de juego con los trazos del dibujo, efímero y local a esa pantalla.
- **Orden de reto**: acción pedida desde la ventana del presentador (empezar, terminar ya, elegir quién actúa) que la pantalla de juego valida y aplica.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Un presentador que conoce la aplicación completa un reto de principio a fin (abrir, ver el secreto, empezar, terminar, juzgar y revelar) en menos de 10 pulsaciones, sin tocar la pantalla proyectada, y con puntuación correcta.
- **SC-002**: En el 100 % de las fases de los tres tipos de reto, el texto del secreto no aparece en ningún texto visible ni accesible de la pantalla de juego antes de «Revelar respuesta», con la ventana del presentador abierta o cerrada.
- **SC-003**: Toda orden de reto dada desde la ventana del presentador se refleja en la pantalla proyectada y en la propia ventana en menos de 1 segundo, y el temporizador no se desvía más de 1 segundo entre las dos.
- **SC-004**: Las acciones de reto no suben la revisión del estado de la partida y no escriben nada nuevo en el almacenamiento local (verificable por inspección tras un reto completo).
- **SC-005**: Un trazo en la pizarra aparece sin retraso perceptible (menos de 100 ms desde el movimiento del puntero) y «Deshacer trazo» y «Borrar todo» surten efecto de inmediato.
- **SC-006**: Todas las acciones del reto se pueden hacer solo con teclado (salvo el trazo en la pizarra), y un presentador nuevo entiende en menos de 10 segundos qué pulsar para empezar.
- **SC-007**: Tras saltar, resolver o deshacer un reto, no quedan fase, temporizador ni trazos del reto anterior en el siguiente.
- **SC-008**: Las pruebas automáticas del reto (componentes y un e2e de un reto completo) pasan sin conexión a internet.

## Assumptions

- La pantalla de juego (002), el editor (003), la ventana de presentador (004) y la reproducción multimedia (005) son la base. Las preguntas de reto ya se crean y validan con tipo y secreto; esta feature solo las juega.
- Quien actúa en categorías individuales ya lo determina el motor (responsable del turno con su miembro), por lo que no hay cambios de dominio; en las colectivas la elección del miembro es solo informativa y no afecta a la puntuación.
- El presentador enseña el secreto a quien actúa mediante su propia pantalla o de viva voz; una tercera ventana o dispositivo para quien actúa queda fuera de alcance, por simplicidad (principio VI).
- La separación del secreto es de presentación, no de seguridad, igual que en la 004: la partida compartida con la ventana del presentador ya contiene el secreto, y la pantalla de juego lo conoce pero no lo pinta.
- Un solo reto activo a la vez; el temporizador del reto no se puede pausar (se puede terminar antes con «Terminar ya»).
- Se incluye pizarra en pantalla para el dibujo porque el público ve el proyector y el papel físico no se vería, y se limita a lo esencial (trazo, deshacer, borrar todo, un solo color y grosor); colores, grosores, borrador, guardar imagen o ver la pizarra en la ventana del presentador quedan fuera.
- Los trazos se capturan con los eventos de puntero del navegador y se pintan en un lienzo; no se añaden librerías.
- El robo en un reto se juzga directamente, sin repetir la actuación, como regla por defecto.
- El aviso de fin de tiempo es el que ya tiene la 002.
- Fuera de alcance: bancos de preguntas (007), las mejoras visuales de la 005 (como el título de YouTube visible al reproducir, aplazado), subida de archivos, edición de la pizarra más allá de deshacer y borrar, y la persistencia del reto o del dibujo.
