# Feature Specification: Reproducción multimedia

**Feature Branch**: `005-media-playback`

**Created**: 2026-12-16

**Status**: Draft

**Input**: User description: "Reproducción real de las preguntas de audio, vídeo e imagen en la pantalla de juego (#/jugar), con fuente de YouTube o archivo propio, respetando el fragmento (inicio y fin) y las pistas progresivas de audio; el presentador la controla desde su ventana (#/presentador) sin desvelar la respuesta; fallos de carga sin romper la partida."

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Reproducir una pregunta de audio o vídeo en la pantalla proyectada (Priority: P1)

El presentador abre una casilla de audio o de vídeo. En la pantalla proyectada aparece el enunciado y un reproductor con un botón grande «Reproducir» y una breve explicación («Pulsa Reproducir para empezar: el navegador no permite iniciar el sonido solo»). Al pulsarlo, suena (o se ve) únicamente el fragmento indicado, desde su inicio hasta su fin, y se detiene solo al llegar al final. Puede pausar, reanudar y repetir el fragmento. La fuente es un vídeo de YouTube o un archivo propio de la aplicación; para el público es indiferente.

**Why this priority**: Es el hueco que motiva la feature: hoy esas preguntas solo muestran «Contenido multimedia disponible próximamente» y no se pueden jugar.

**Independent Test**: Abrir una pregunta de audio con un archivo propio y un fragmento de pocos segundos, pulsar «Reproducir», comprobar que suena, que se detiene en el fin del fragmento y que «Repetir» lo vuelve a empezar desde el inicio.

**Acceptance Scenarios**:

1. **Given** una pregunta de audio o vídeo abierta, **When** aparece en la pantalla de juego, **Then** el reproductor está detenido, se ve el botón «Reproducir» con su explicación y nada suena hasta que alguien lo pulsa.
2. **Given** un fragmento con inicio y fin, **When** se pulsa «Reproducir», **Then** la reproducción comienza en el inicio y se detiene sola en el fin, quedando listo para repetir.
3. **Given** un fragmento en reproducción, **When** se pulsa «Pausar» y luego «Reproducir», **Then** continúa desde donde se pausó; con «Repetir fragmento» vuelve a empezar desde el inicio.
4. **Given** una pregunta sin inicio o sin fin (solo posible en archivo propio), **When** se reproduce, **Then** se usa el principio y/o el final del archivo.
5. **Given** una pregunta de audio con fuente de YouTube, **When** se reproduce, **Then** el público oye el audio pero la imagen del vídeo no se muestra.
6. **Given** una pregunta de vídeo con fuente de YouTube, **When** se reproduce, **Then** el vídeo se ve a gran tamaño, sin título, sugerencias ni otros textos de YouTube que puedan desvelar la respuesta.
7. **Given** cualquier reproductor, **When** se usa solo el teclado, **Then** todos sus controles se alcanzan con el tabulador, tienen foco visible y nombre accesible en español.

---

### User Story 2 - Controlar la reproducción desde la ventana del presentador (Priority: P1)

El presentador, desde su portátil, ve en su ventana los controles de la pregunta multimedia: «Reproducir», «Pausar», «Repetir fragmento» y, en las de audio con pistas, «Siguiente pista». Los pulsa y la pantalla proyectada reacciona. Ve también el estado actual (detenido, reproduciendo, pausado, fragmento terminado, error) y el paso de pista en que está. Esos mismos controles también están en la pantalla de juego.

**Why this priority**: El presentador no debería tocar la ventana proyectada, y cuenta con ella para gestionar el ritmo (por ejemplo, repetir una pista mientras los equipos deliberan).

**Independent Test**: Con las dos ventanas abiertas y una pregunta de audio abierta, pulsar «Reproducir» en la ventana del presentador y comprobar que suena en la proyectada; pausar, repetir y cambiar de pista desde el presentador, con el estado reflejado en ambas.

**Acceptance Scenarios**:

1. **Given** una pregunta multimedia abierta y las dos ventanas conectadas, **When** el presentador pulsa «Reproducir» en su ventana, **Then** la reproducción empieza en la pantalla proyectada y el estado «Reproduciendo» se ve en ambas.
2. **Given** una reproducción en curso, **When** el presentador pulsa «Pausar» o «Repetir fragmento» en su ventana, **Then** la pantalla proyectada pausa o reinicia el fragmento.
3. **Given** que el navegador exige un gesto del usuario en la pantalla proyectada para reproducir sonido, **When** el presentador pulsa «Reproducir» en su ventana sin que se haya habilitado antes el sonido allí, **Then** la ventana del presentador indica que hay que pulsar «Reproducir» una vez en la pantalla proyectada, y la orden no se pierde de forma silenciosa.
4. **Given** que se pulsa «Reproducir» dos veces desde dos ventanas casi a la vez, **When** llegan las órdenes, **Then** el resultado es el mismo que con una sola pulsación y la reproducción no se corrompe.
5. **Given** que se abre otra pregunta, se salta o se resuelve la actual, **When** cambia la pregunta abierta, **Then** la reproducción anterior se detiene y los controles de las dos ventanas reflejan la nueva pregunta.
6. **Given** la ventana del presentador sin pantalla de juego conectada, **When** la mira, **Then** no aparecen controles de reproducción y se ve el mismo aviso de desconexión de la 004 (como el resto de controles de partida).

---

### User Story 3 - Pistas progresivas en preguntas de audio (Priority: P2)

Una pregunta de audio puede definir pistas progresivas (por ejemplo, hasta el segundo 46, luego el 50 y luego el 58). La primera reproducción solo deja oír hasta el primer punto; el presentador pulsa «Siguiente pista» para descubrir más audio, y cada pulsación amplía el fragmento audible hasta el siguiente punto. Cuando se llega a la última pista, el botón queda desactivado. La pantalla muestra «Pista 1 de 3» (sin desvelar nada más).

**Why this priority**: Es la mecánica distintiva de las preguntas de audio, pero la US1 y la US2 ya dan una pregunta de audio jugable.

**Independent Test**: Con una pregunta con tres pasos, reproducir (se detiene en el primer paso), pulsar «Siguiente pista» y reproducir, comprobar que el límite pasa al segundo paso, y repetir hasta agotar los pasos.

**Acceptance Scenarios**:

1. **Given** una pregunta de audio con pistas, **When** se abre, **Then** se indica «Pista 1 de N» y el fragmento audible termina en el primer paso.
2. **Given** la pista k de N, **When** se pulsa «Siguiente pista», **Then** pasa a «Pista k+1 de N» y el audio llega hasta el paso siguiente; el inicio sigue siendo el inicio del fragmento y «Repetir fragmento» reproduce todo lo permitido por la pista actual.
3. **Given** que se ha llegado a la última pista, **When** se mira el control, **Then** «Siguiente pista» está desactivado y el audio llega hasta el último paso.
4. **Given** una pregunta de audio sin pistas, **When** se abre, **Then** no aparecen controles de pista y se reproduce el fragmento completo.
5. **Given** que se reproduce el audio de una pista, **When** el audio llega al límite de la pista, **Then** se detiene solo en ese punto exacto (con tolerancia de décimas de segundo).

---

### User Story 4 - Imágenes y fallos de carga sin romper la partida (Priority: P2)

Una pregunta de imagen muestra la imagen a gran tamaño en la pantalla proyectada, con una descripción accesible que no desvela la respuesta. Si algo falla al cargar un recurso (vídeo de YouTube no disponible o no incrustable, archivo inexistente, sin conexión), la pantalla muestra un mensaje claro en español («No se ha podido cargar el vídeo…») con un botón «Reintentar», y el presentador sigue viendo la respuesta y puntuando como siempre.

**Why this priority**: Las imágenes son sencillas y los fallos son inevitables en el aula (Wi-Fi, vídeos retirados); la partida no puede depender de ellos.

**Independent Test**: Abrir una pregunta de imagen con un archivo de prueba y comprobar que se ve; abrir otra con un archivo inexistente y comprobar el mensaje, que el botón «Reintentar» está disponible y que se puede marcar «Acierto» o «Fallo» igualmente.

**Acceptance Scenarios**:

1. **Given** una pregunta de imagen abierta, **When** se muestra, **Then** la imagen aparece a gran tamaño, sin deformarse, con el enunciado y sin texto alternativo que desvele la respuesta.
2. **Given** un archivo de audio, vídeo o imagen que no existe, **When** se abre la pregunta, **Then** se muestra un mensaje de error comprensible en español y el resto de la pantalla funciona.
3. **Given** un vídeo de YouTube que no se puede reproducir (retirado, privado, no incrustable o sin conexión), **When** se intenta reproducir, **Then** se muestra el mismo mensaje de error y la ventana del presentador también ve que hay un fallo de carga.
4. **Given** un fallo de carga, **When** el presentador pulsa «Acierto» o «Fallo» o salta la pregunta, **Then** la partida avanza igual que sin fallo, sin pérdida de puntos ni de estado.
5. **Given** un fallo por falta de conexión, **When** la conexión vuelve y se pulsa «Reintentar», **Then** el recurso se carga y se puede reproducir sin recargar la página.

---

### User Story 5 - La solución no se filtra por el contenido multimedia (Priority: P1)

El contenido multimedia nunca revela la respuesta por sí mismo: ni un título visible, ni un nombre de archivo, ni una descripción accesible, ni un texto de la ventana del reproductor. La respuesta solo aparece tras «Revelar respuesta», como hasta ahora. En las preguntas con vídeo de YouTube se usa un modo que no muestra título ni sugerencias y que minimiza las cookies.

**Why this priority**: Mantiene la regla central de las features 002 y 004 (nada de secretos por accidente) en un contenido que no controlamos.

**Independent Test**: Abrir cada tipo de pregunta multimedia con una respuesta reconocible y comprobar que su texto no aparece en el contenido ni en los nombres accesibles de la pantalla de juego antes de revelar.

**Acceptance Scenarios**:

1. **Given** cualquier pregunta multimedia abierta y sin revelar, **When** se inspecciona la pantalla de juego, **Then** la respuesta no aparece en ningún texto visible ni accesible, incluidos los nombres de los controles y del reproductor.
2. **Given** una pregunta de vídeo de YouTube, **When** se muestra, **Then** no se ve el título del vídeo ni el nombre del canal, ni se ofrecen sugerencias ni enlaces para abrirlo fuera de la aplicación.
3. **Given** una pregunta multimedia, **When** el presentador pulsa «Revelar respuesta», **Then** la respuesta aparece en la pantalla proyectada como en las demás preguntas, y la reproducción puede seguir usándose.
4. **Given** una pregunta de audio con pistas, **When** no se ha pulsado «Siguiente pista», **Then** no se puede oír más audio del permitido por la pista actual por ningún control de la pantalla.

---

### Edge Cases

- Recarga de la pantalla de juego en mitad de una reproducción: la pregunta sigue abierta y el reproductor vuelve detenido, en la pista 1 y sin recordar la posición (no se guarda nada nuevo); la respuesta vuelve a estar oculta.
- Recarga o cierre de la ventana del presentador: al reconectarse ve el estado actual de la reproducción (por ejemplo «Pausado» en la pista 2) sin intervenir.
- Se resuelve, salta, deshace o se abre otra pregunta durante la reproducción: el sonido se detiene de inmediato y no queda audio sonando bajo el tablero.
- Se agota el temporizador mientras suena el audio: se avisa como en la 002 y la reproducción no se interrumpe por ello.
- Fin del fragmento mientras se pulsa «Pausar» o «Siguiente pista» a la vez: el estado final es coherente en ambas ventanas.
- Órdenes de reproducción obsoletas (de antes de un cambio de pregunta o de un reinicio): se descartan y no afectan a la pregunta actual.
- Pistas incoherentes con el fragmento (no deberían existir porque el editor las valida): se usa el último paso válido y no se rompe la pantalla.
- Fragmento con inicio y sin fin en un archivo propio: se reproduce hasta el final del archivo.
- Archivo propio que existe pero no es del tipo esperado o está corrupto: se trata como fallo de carga.
- Una pregunta multimedia en una partida con dos pantallas de juego: solo la que tiene el control reproduce; la otra solo muestra el aviso de la 004.
- El navegador bloquea el audio hasta un gesto del usuario en la pantalla proyectada: el botón «Reproducir» de esa pantalla siempre está disponible y la explicación indica qué hacer.
- Presentador y pantalla en distintos navegadores o sin comunicación entre ventanas: la pantalla de juego funciona sola con sus propios controles, como en la 004.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Las preguntas de audio y de vídeo DEBEN reproducirse en la pantalla de juego, a partir de una fuente de YouTube (identificador de vídeo) o de un archivo propio de la aplicación o enlace directo, sustituyendo al marcador «Contenido multimedia disponible próximamente».
- **FR-002**: La reproducción DEBE respetar el fragmento: empieza en el inicio (o en el principio del archivo si no hay) y se detiene sola en el fin (o en el final del archivo si no hay).
- **FR-003**: La reproducción NO DEBE empezar sola: requiere una acción explícita sobre el botón «Reproducir» (o el control equivalente), y la pantalla DEBE explicar con un texto en español por qué hace falta pulsarlo.
- **FR-004**: La pantalla de juego DEBE ofrecer los controles «Reproducir»/«Pausar», «Repetir fragmento» y, en el audio con pistas, «Siguiente pista», operables con ratón y teclado y con nombre accesible.
- **FR-005**: En el audio con pistas, el audio permitido DEBE ser el del tramo desde el inicio hasta el paso de la pista actual; «Siguiente pista» avanza un paso, se desactiva en el último y la pantalla indica «Pista k de N». El audio por encima del paso actual NO DEBE poder oírse con ningún control.
- **FR-006**: Las preguntas de audio con fuente de YouTube NO DEBEN mostrar la imagen del vídeo; las de vídeo la muestran a gran tamaño.
- **FR-007**: Las preguntas de imagen DEBEN mostrar la imagen de su origen sin deformarla y a un tamaño legible en proyector.
- **FR-008**: La ventana del presentador DEBE mostrar, para una pregunta multimedia abierta, el estado de la reproducción (detenido, reproduciendo, pausado, fragmento terminado, error) y los mismos controles que la pantalla de juego (salvo en imagen, que no tiene controles), con los mismos efectos.
- **FR-009**: Las órdenes de reproducción del presentador DEBEN ejecutarse en la pantalla de juego, que es la única fuente de verdad del estado de reproducción; las órdenes DEBEN llevar la revisión del estado para que las obsoletas se descarten, y las rechazadas DEBEN comunicarse al presentador con un mensaje en español.
- **FR-010**: El estado de reproducción (estado, pista actual, error) DEBE formar parte de lo que la pantalla de juego comparte con las ventanas de presentador, y estas DEBEN verlo cambiar sin recargar y de forma perceptible como inmediata.
- **FR-011**: Si el navegador impide reproducir por falta de un gesto del usuario en la pantalla de juego, la ventana del presentador DEBE informar de ello y de qué hacer, en lugar de fallar en silencio.
- **FR-012**: Los fallos de carga (recurso inexistente, vídeo de YouTube no disponible o no incrustable, falta de conexión) DEBEN mostrar un mensaje claro en español en la pantalla de juego y en la del presentador, con una acción «Reintentar», sin romper la partida: se puede puntuar, saltar, deshacer y revelar como siempre.
- **FR-013**: La respuesta, la opción correcta y los secretos NO DEBEN mostrarse en ningún texto visible ni accesible de la pantalla de juego antes de revelar, incluidos los nombres, descripciones y etiquetas de los controles y del reproductor (se mantiene FR-007 de la 004 y FR-006 de la 002).
- **FR-014**: El vídeo de YouTube DEBE mostrarse sin título, sin sugerencias de otros vídeos ni controles que permitan abrirlo en YouTube, y con el mínimo posible de cookies de seguimiento.
- **FR-015**: Al cambiar la pregunta abierta (abrir otra, saltar, resolver, deshacer, terminar la partida o cambiar de partida), la reproducción DEBE detenerse y el estado de reproducción DEBE reiniciarse; las órdenes anteriores no deben afectar a la pregunta nueva.
- **FR-016**: Con una pantalla de juego no activa (segunda ventana en modo aviso, o cerrada), NO DEBE reproducirse nada.
- **FR-017**: El estado y la posición de reproducción NO se guardan: tras recargar la pantalla de juego, la pregunta sigue abierta con el reproductor detenido y en la primera pista.
- **FR-018**: Esta feature NO DEBE añadir almacenamiento persistente nuevo ni cambiar las reglas del dominio ni el formato de las partidas guardadas (la 003 ya crea y valida estas preguntas); tampoco incluye dinámicas de reto ni bancos de preguntas.
- **FR-019**: La interfaz DEBE estar en español, ser legible en proyector (controles grandes, alto contraste, nada esencial solo por el color) y operable por completo con teclado, con foco visible.
- **FR-020**: Las pruebas automáticas DEBEN poder verificar la reproducción con medios propios de prueba, sin depender de internet ni de YouTube.

### Key Entities

- **Pregunta multimedia**: pregunta de audio, vídeo o imagen de una partida ya existente, con su fuente, fragmento y, en el audio, pistas progresivas.
- **Fuente multimedia**: de dónde sale el contenido: vídeo de YouTube (identificador) o archivo propio/enlace directo.
- **Estado de reproducción**: situación del reproductor de la pregunta abierta: estado (detenido, reproduciendo, pausado, terminado, error), pista actual y, si procede, el motivo del error. Es efímero y se comparte entre ventanas; no se guarda.
- **Orden de reproducción**: acción pedida desde la ventana del presentador (reproducir, pausar, repetir, siguiente pista, reintentar) que la pantalla de juego valida y aplica.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: En el 100 % de las preguntas de audio y vídeo con medio disponible, el presentador consigue que suene o se vea el fragmento con una sola pulsación de «Reproducir» tras abrir la pregunta, y se detiene en el fin del fragmento con un margen de menos de medio segundo.
- **SC-002**: En el audio con N pistas, cada «Siguiente pista» amplía el audio disponible exactamente hasta el paso siguiente, y nunca se oye más allá del paso actual (margen de menos de medio segundo).
- **SC-003**: Toda orden de reproducción dada desde la ventana del presentador se refleja en la pantalla proyectada y en la propia ventana en menos de 1 segundo.
- **SC-004**: Ante cualquier fallo de carga, el mensaje aparece en menos de 10 segundos, y en el 100 % de los casos se puede seguir puntuando y avanzando sin recargar.
- **SC-005**: Ninguna respuesta, opción correcta o secreto es visible o accesible en la pantalla de juego antes de revelar en ninguna pregunta multimedia, con la ventana del presentador abierta o cerrada.
- **SC-006**: Todas las acciones de reproducción se pueden realizar solo con teclado, y un presentador nuevo entiende en menos de 10 segundos qué hay que pulsar para que empiece el sonido.
- **SC-007**: Tras abrir, saltar o resolver una pregunta, no queda sonido de la anterior en ningún momento.
- **SC-008**: Las pruebas automáticas de reproducción pasan sin conexión a internet.

## Assumptions

- La pantalla de juego (002), el editor (003) y la ventana de presentador (004) son la base. Las preguntas multimedia ya se crean y validan; esta feature solo las reproduce.
- Un «archivo propio» es un archivo servido con la aplicación (carpeta de medios) o un enlace directo, tal y como ya permite el editor; no se suben archivos desde la interfaz.
- El navegador dispone de reproducción de audio, vídeo e imágenes estándar; los formatos admitidos son los que el navegador reproduzca. Un formato no soportado se trata como fallo de carga.
- Los vídeos de YouTube requieren conexión y que el vídeo permita la incrustación; no es posible garantizar la ausencia total de cookies de YouTube, solo minimizarlas.
- Con el reproductor de YouTube no siempre se puede garantizar la precisión del fin del fragmento al milisegundo; se acepta un margen de menos de medio segundo. El contenido del propio vídeo puede revelar la respuesta (por ejemplo, un rótulo en pantalla); evitarlo es responsabilidad de quien crea la pregunta.
- Se parte de un solo reproductor activo a la vez, en la pantalla de juego con el control.
- El estado de reproducción es efímero: no se persiste, ni siquiera la pista actual (principio VI de la constitución).
- La separación del secreto es de presentación, no de seguridad, igual que en la 004.
- Fuera de alcance: retos (feature 006, ya implementada), bancos de preguntas (007), subida de archivos, edición de los medios y control del volumen del sistema. Los números de carpeta de las features son secuenciales, así que esta es la 005.
