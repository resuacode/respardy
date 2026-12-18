# Feature Specification: Bancos de preguntas

**Feature Branch**: `007-banks`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User description: "Bancos de preguntas: que el presentador pueda partir de un banco para montar una partida sin escribir cada pregunta a mano. Elegir un banco desde el editor y añadir categorías enteras o preguntas sueltas a un borrador, adaptando las puntuaciones a las filas; guardar categorías propias como banco (exportar); al menos dos bancos incluidos con preguntas de reto, audio y vídeo sin derechos de autor; importar un banco propio desde un archivo JSON con errores comprensibles; los bancos incluidos funcionan sin conexión; nada nuevo en localStorage."

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Montar una partida a partir de un banco incluido (Priority: P1)

El presentador está editando un borrador de partida (feature 003) y pulsa «Añadir desde un banco». Aparece una lista con los bancos incluidos en la aplicación (título, descripción y número de categorías y preguntas). Al elegir uno ve sus categorías y, dentro de cada una, sus preguntas con su tipo (abierta, opciones, audio, vídeo, imagen, reto) y su valor. Marca categorías enteras o preguntas sueltas y pulsa «Añadir al borrador»: lo marcado aparece como categorías nuevas del borrador, con las puntuaciones ajustadas a las filas de la partida. Después sigue editando o pulsa «Jugar» como siempre.

**Why this priority**: Es el objetivo de la feature: no escribir cada pregunta a mano. Con solo esta historia ya hay un MVP útil.

**Independent Test**: Con un borrador nuevo, abrir el selector de bancos, elegir un banco incluido, añadir una categoría entera y comprobar que aparece en el borrador con todas sus preguntas, que cada pregunta tiene el valor de una fila de la partida y que el borrador se puede jugar.

**Acceptance Scenarios**:

1. **Given** el editor con un borrador abierto, **When** se pulsa «Añadir desde un banco», **Then** se muestra la lista de bancos incluidos con título, descripción y recuento de categorías y preguntas, sin pedir conexión.
2. **Given** un banco elegido, **When** se muestra su contenido, **Then** se ven todas sus categorías y, en cada una, sus preguntas con tipo y valor; el enunciado se ve completo pero nunca la respuesta ni el secreto de un reto (solo el tipo de reto), de modo que quien comparte pantalla no desvela nada por accidente.
3. **Given** un banco elegido, **When** se marca una categoría entera y se pulsa «Añadir al borrador», **Then** el borrador gana una categoría con el mismo nombre y las mismas preguntas, y se avisa de cuántas categorías y preguntas se han añadido.
4. **Given** un banco elegido, **When** se marcan preguntas sueltas de una o varias categorías, **Then** cada categoría con alguna pregunta marcada se añade al borrador solo con las marcadas.
5. **Given** una categoría del banco con tantas preguntas como filas tiene la partida, **When** se añade, **Then** las preguntas se ordenan de menor a mayor valor y cada una toma el valor de la fila que le corresponde en ese orden.
6. **Given** una categoría con menos preguntas que filas, **When** se añade, **Then** las preguntas ocupan las primeras filas por orden de valor y las filas restantes se rellenan con preguntas abiertas vacías (como al añadir una fila en el editor), y se avisa de cuántas hay que completar.
7. **Given** una selección de una categoría con más preguntas que filas, **When** se intenta añadir, **Then** no se añade nada y se explica cuántas preguntas caben («La partida tiene 3 filas: marca como máximo 3 preguntas de «Geografía»»).
8. **Given** una categoría del banco cuyo nombre ya existe en el borrador (sin distinguir mayúsculas ni tildes de uso), **When** se añade, **Then** se añade con el nombre distinguible («Geografía (2)») para que el borrador siga siendo válido, y la categoría ya existente no se toca.
9. **Given** que se añade dos veces el mismo banco o categoría, **When** se mira el borrador, **Then** hay dos categorías independientes con identificadores distintos y modificar una no altera la otra ni el banco.
10. **Given** el selector abierto, **When** se cierra sin añadir, **Then** el borrador queda exactamente igual.
11. **Given** un borrador recién creado, cuya única categoría sigue siendo la vacía que trae por defecto (sin tocar), **When** se añade algo de un banco, **Then** esa categoría vacía se retira y se avisa («Se ha retirado 1 categoría vacía»), para que la partida resultante se pueda jugar sin borrar nada a mano; las categorías vacías que el usuario haya editado (con enunciado, respuesta o tiempo) nunca se retiran.

---

### User Story 2 - Los bancos incluidos traen reto, audio y vídeo listos para jugar (Priority: P1)

La aplicación incluye al menos dos bancos pequeños y válidos que sirven de ejemplo y de contenido real: uno de cultura general con preguntas abiertas, de opciones e imagen, y otro de fiesta/multimedia con preguntas de reto (imitación, dibujo y mímica), de audio y de vídeo. Los medios son de creación propia o de licencia libre y se indica su origen en el propio banco. Los bancos funcionan sin conexión una vez cargada la aplicación (listarlos, explorarlos, añadirlos y empezar a jugar) y no dependen de ningún servicio externo. En el repositorio, la validación de bancos revisa cada archivo con las mismas reglas que la aplicación y falla el CI si alguno no es válido.

**Why this priority**: Sin bancos incluidos la función no sirve para nada el primer día; y sin validación en CI los bancos se romperían sin que nadie lo notara.

**Independent Test**: Ejecutar la validación de bancos (debe pasar con los bancos incluidos y fallar con un banco roto), y añadir al borrador las preguntas de audio, vídeo y reto del banco de fiesta y jugarlas sin conexión.

**Acceptance Scenarios**:

1. **Given** el repositorio, **When** se ejecuta la validación de bancos, **Then** cada archivo de banco se valida con las reglas del dominio y se imprime, por cada error, el archivo y la ubicación en español; si hay errores el proceso termina con fallo.
2. **Given** los bancos incluidos, **When** se cuentan, **Then** hay al menos dos, cada uno con al menos dos categorías, y entre los dos hay al menos una pregunta de cada tipo: abierta, opciones, imagen, audio, vídeo y reto (los tres tipos de reto: imitación, dibujo y mímica).
3. **Given** un banco incluido con medios, **When** se revisan sus preguntas de audio, vídeo e imagen, **Then** cada medio es de creación propia o de licencia libre, y el banco declara su autoría o licencia en la descripción.
4. **Given** que la página ya está cargada y se pierde la conexión, **When** se abre el selector de bancos, se añaden categorías y se empieza a jugar, **Then** todo funciona igual; los medios de archivo (audio, vídeo, imagen) son del mismo sitio que la aplicación y no de servicios externos, de modo que se reproducen mientras el sitio sea accesible (en un servidor local o del aula sí funcionan sin internet), pero la aplicación no los guarda para uso sin acceso al sitio.
5. **Given** un banco incluido, **When** se añade a una partida, **Then** la partida resultante pasa la validación de partidas sin más cambios que completar las preguntas vacías que se hayan rellenado por falta de preguntas.

---

### User Story 3 - Importar un banco propio desde un archivo (Priority: P2)

El presentador tiene un banco en un archivo JSON (de un compañero, o guardado por él mismo). Desde el selector de bancos pulsa «Importar banco…», elige el archivo y el banco aparece en la lista como «Importado» junto a los incluidos, para usarlo igual que ellos. Si el archivo no es válido, ve una lista de errores en español que dicen dónde está cada problema (por ejemplo «Categoría 2 «Cine» › pregunta de 300 › opciones: debe haber al menos 2») y no se importa nada.

**Why this priority**: Permite compartir y reutilizar bancos sin tocar el repositorio, pero la feature ya es útil sin ello.

**Independent Test**: Importar un banco válido y añadir una categoría suya al borrador; importar uno con tres errores y comprobar que se listan los tres en español y que la lista de bancos no cambia.

**Acceptance Scenarios**:

1. **Given** el selector de bancos, **When** se importa un archivo con un banco válido, **Then** aparece en la lista marcado como importado, se puede abrir y usar como los demás, y se confirma con un mensaje.
2. **Given** un archivo que no es JSON, demasiado grande (más de 2 MiB, como las partidas) o con una versión de esquema no soportada, **When** se importa, **Then** se muestra un único mensaje claro en español y no cambia nada.
3. **Given** un archivo con varios errores de validación, **When** se importa, **Then** se listan todos con su ubicación legible en español, sin cifras internas ni jerga técnica.
4. **Given** un archivo que es una partida (no un banco), **When** se importa como banco, **Then** el mensaje lo dice explícitamente y propone importarlo con «Importar JSON» en la lista de partidas.
5. **Given** un banco importado y la aplicación recargada, **When** se vuelve a abrir el selector, **Then** el banco importado ya no está (no se guarda nada); se avisa en el selector de que los bancos importados duran hasta recargar la página.
6. **Given** un banco importado con el mismo identificador que uno incluido, **When** se importa, **Then** conviven en la lista sin confundirse, y el importado se distingue por la etiqueta «Importado».

---

### User Story 4 - Guardar mis categorías como banco (Priority: P2)

El presentador ha escrito categorías en su borrador y quiere reutilizarlas en otras partidas. En el editor pulsa «Guardar como banco», marca las categorías que quiere, escribe el título del banco (y, si quiere, una descripción) y descarga un archivo JSON. Ese archivo se puede importar después (historia 3) o compartir. No se sube nada a ningún servidor.

**Why this priority**: Cierra el ciclo (crear → reutilizar → compartir) pero, para el uso inmediato, no es imprescindible.

**Independent Test**: Guardar dos categorías de un borrador como banco, importar el archivo descargado y comprobar que ofrece esas dos categorías con las mismas preguntas.

**Acceptance Scenarios**:

1. **Given** un borrador con categorías, **When** se pulsa «Guardar como banco», **Then** se pide el título, se pueden marcar las categorías (todas marcadas por defecto) y se descarga un archivo JSON con nombre derivado del título.
2. **Given** categorías con preguntas incompletas o inválidas, **When** se intenta guardar, **Then** se muestran los errores en español y no se descarga nada, para no producir bancos que luego no se pueden importar.
3. **Given** un banco descargado, **When** se importa (historia 3), **Then** las categorías y preguntas coinciden con las del borrador original, incluidos los valores de cada pregunta.
4. **Given** ninguna categoría marcada o el título vacío, **When** se intenta guardar, **Then** se indica qué falta y no se descarga nada.
5. **Given** categorías de un borrador, **When** se guardan como banco, **Then** el banco no incluye equipos, puntuaciones de la partida ni ajustes, solo categorías y preguntas.

---

### User Story 5 - Usar bancos con el teclado y en el proyector (Priority: P2)

Todo el flujo (elegir banco, abrir, marcar, añadir, importar, guardar) se hace con el teclado y con foco visible; el selector se abre como un cuadro de diálogo que atrapa el foco, se cierra con Escape y devuelve el foco al botón que lo abrió. Los textos son grandes y de alto contraste, y el tipo de pregunta se indica con texto, no solo con color o icono.

**Why this priority**: Es un principio de la constitución (V), pero la funcionalidad existe sin él.

**Independent Test**: Recorrer el flujo completo solo con teclado, y comprobar con un lector de accesibilidad que cada control tiene nombre y que Escape cierra el cuadro devolviendo el foco.

**Acceptance Scenarios**:

1. **Given** el selector abierto, **When** se navega con Tab, **Then** el orden es lógico, el foco es siempre visible y no escapa del cuadro de diálogo.
2. **Given** el selector abierto, **When** se pulsa Escape, **Then** se cierra sin añadir nada y el foco vuelve al botón «Añadir desde un banco».
3. **Given** un resultado (añadido, error, importado), **When** se produce, **Then** se anuncia con un aviso accesible, no solo visual.

---

### Edge Cases

- Un banco cuyas preguntas tienen valores muy distintos a los de las filas (por ejemplo 10, 20, 30 con filas 100, 200, 300): se reasignan por orden de valor a las filas; los valores del banco se usan solo para ordenar.
- Una categoría del banco con preguntas con el mismo valor no existe: el esquema de bancos ya lo rechaza (valores repetidos dentro de una categoría).
- Un banco cuyos identificadores de categoría coinciden con los de categorías ya presentes en el borrador: se generan identificadores nuevos siempre; los del banco no se reutilizan.
- Añadir al borrador una categoría de modo «individual» y una de modo «colectivo»: se conserva el modo de cada una.
- Una pregunta de audio con pasos de revelado y fragmento: se conserva intacta (medio, inicio, fin, pasos, tiempo límite) al añadirla.
- Se añaden a un borrador con filas editadas después (valores no múltiplos de 100): se respetan las filas de la partida tal cual.
- Se importa el mismo archivo dos veces: la segunda vez sustituye al banco importado con el mismo identificador, sin duplicarlo en la lista.
- Un banco con preguntas con medios no disponibles (archivo ausente o vídeo de YouTube retirado): se añade igualmente; el error aparecerá al reproducir, como ya hace la 005 para cualquier pregunta.
- Lista vacía de bancos (sin incluidos ni importados): el selector explica cómo importar uno.
- Muchas categorías o preguntas en un banco: la vista sigue siendo recorrible con teclado sin cortar contenido.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: El editor MUST ofrecer, para un borrador abierto, la acción «Añadir desde un banco» que muestra los bancos disponibles (incluidos e importados) con título, descripción y número de categorías y preguntas.
- **FR-002**: Al elegir un banco, el sistema MUST mostrar sus categorías y preguntas con tipo y valor, y MUST NOT mostrar respuestas ni secretos de reto.
- **FR-003**: El usuario MUST poder marcar categorías enteras o preguntas sueltas y añadir la selección al borrador en una sola acción; cada categoría con alguna pregunta marcada produce una categoría nueva en el borrador.
- **FR-004**: Al añadir, el sistema MUST adaptar los valores de las preguntas a las filas de la partida: ordenar por valor ascendente y asignar la fila correspondiente por posición.
- **FR-005**: Si una categoría tiene menos preguntas que filas, el sistema MUST rellenar las filas restantes con preguntas abiertas vacías y avisar de cuántas hay que completar; si la selección de una categoría supera el número de filas, MUST rechazar la acción sin cambiar el borrador y explicar el límite.
- **FR-006a**: Al añadir, el sistema MUST retirar las categorías del borrador que sean un marcador vacío sin tocar (todas sus preguntas abiertas sin enunciado, respuesta ni tiempo) y avisarlo; nunca retira categorías con contenido.
- **FR-006**: El sistema MUST dar siempre identificadores nuevos a las categorías añadidas y MUST evitar nombres repetidos (sin distinguir mayúsculas) añadiendo un sufijo numérico «(2)», «(3)»…, sin alterar las categorías existentes.
- **FR-007**: El sistema MUST conservar sin cambios el resto de campos de cada pregunta (tipo, enunciado, respuesta, tiempo límite, opciones, medio, pasos de revelado, imagen, tipo y secreto de reto) y el modo de la categoría.
- **FR-008**: El sistema MUST incluir al menos dos bancos válidos que, entre los dos, contengan preguntas de los seis tipos y de los tres tipos de reto, con medios sin derechos de autor y su autoría o licencia declarada.
- **FR-009**: La validación de bancos del repositorio MUST validar cada archivo con las mismas reglas del dominio que usa la aplicación, imprimir cada error con archivo y ubicación en español, terminar con fallo si hay alguno, y ejecutarse en el CI.
- **FR-010**: Los bancos incluidos MUST estar disponibles sin conexión una vez cargada la aplicación (listar, explorar, añadir y empezar a jugar) y MUST NOT depender de servicios externos; sus medios son archivos propios del mismo sitio.
- **FR-011**: El usuario MUST poder importar un banco desde un archivo JSON; si es válido, MUST aparecer en la lista etiquetado como importado; si no, MUST mostrarse la lista de errores en español con su ubicación y no cambiar nada.
- **FR-012**: La importación MUST rechazar con mensajes específicos los archivos que no son JSON, superan 2 MiB, tienen una versión de esquema no soportada o son una partida en vez de un banco.
- **FR-013**: El usuario MUST poder guardar categorías del borrador como banco: elegir categorías, indicar título y descripción opcional y descargar un archivo JSON válido que contenga solo categorías y preguntas; MUST rechazar con errores en español la exportación de categorías inválidas.
- **FR-014**: Un banco exportado MUST poder importarse de nuevo sin pérdida de categorías, preguntas ni valores.
- **FR-015**: El sistema MUST NOT guardar nada nuevo en el almacenamiento local, ni enviar datos a ningún servidor; los bancos importados viven solo hasta recargar la página y la interfaz lo avisa.
- **FR-016**: Todo el flujo MUST ser operable con teclado, con foco visible, cuadro de diálogo que atrapa el foco, cierre con Escape y retorno del foco, avisos accesibles para resultados y errores, y texto (no solo color) para el tipo de pregunta.
- **FR-017**: El dominio de partidas y bancos MUST NOT cambiar: los bancos usan el esquema de banco existente.

### Key Entities

- **Banco**: colección con título, descripción opcional, identificador y versión de esquema, formada por categorías con sus preguntas; sus valores son libres, no atados a las filas de una partida.
- **Banco disponible**: banco más su origen (incluido o importado), que determina la etiqueta que se muestra y si persiste.
- **Selección**: categorías enteras o preguntas sueltas marcadas por el usuario, agrupadas por categoría de origen.
- **Resultado de añadir**: lo que ocurre al aplicar una selección a un borrador: categorías añadidas, preguntas rellenadas con vacías (a completar), renombres aplicados o rechazo por exceso de preguntas.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Un presentador monta una partida de al menos 3 categorías completas desde un banco incluido en menos de 1 minuto y sin escribir ninguna pregunta.
- **SC-002**: El 100 % de las partidas resultantes de añadir una categoría entera de un banco incluido a un borrador nuevo pasan la validación de partidas sin intervención, salvo las preguntas vacías de relleno, que se avisan.
- **SC-003**: El 100 % de los bancos del repositorio pasan la validación en el CI, y un banco con un error introducido a propósito hace fallar la validación con el archivo y la ubicación del error en español.
- **SC-004**: Con la conexión cortada tras la primera carga, los bancos incluidos se listan, se añaden al borrador y la partida empieza; ningún banco incluido depende de internet más allá del propio sitio de la aplicación.
- **SC-005**: Ninguna respuesta ni secreto de reto aparece en pantalla al explorar un banco, en el 100 % de las pruebas.
- **SC-006**: Un banco exportado y reimportado conserva el 100 % de sus categorías, preguntas y valores.
- **SC-007**: Todo el flujo (elegir, marcar, añadir, importar, guardar) se completa solo con teclado.

## Assumptions

- «Banco incluido» es un archivo del repositorio que viaja con la aplicación; añadir un banco nuevo es añadir un archivo y pasar el CI. El plan decide cómo se entregan a la aplicación.
- El formato de banco es el que ya define el dominio (versión de esquema 1); no se crea formato nuevo.
- Las respuestas se ocultan al explorar para evitar desvelos al compartir pantalla; si el presentador quiere ver una respuesta, la verá en su borrador tras añadirla. Es una decisión por defecto, no de seguridad fuerte.
- Elegir qué filas ocupan las preguntas sueltas (insertar en una categoría existente) queda fuera: las preguntas sueltas siempre forman categorías nuevas en el borrador, que el presentador puede reorganizar con el editor.
- Los bancos importados no se guardan: la constitución limita el almacenamiento local a borradores y partida en curso. Quien quiera conservarlos los mantiene como archivo.
- Los bancos incluidos no usan YouTube: todos sus medios son archivos de creación propia dedicados al dominio público, de modo que funcionan sin conexión; los bancos de terceros que importe el usuario sí pueden usar YouTube (que requiere conexión).
- Limitación conocida: sin acceso al sitio, los archivos de audio y vídeo que no se hayan cargado antes no se reproducen (la 005 muestra «Error de carga» con «Reintentar»). Guardarlos para uso sin acceso exigiría un service worker, que queda fuera de alcance.
- Fuera de alcance: las mejoras visuales de la 005 (título de YouTube visible), editar un banco dentro de la aplicación, borrar bancos incluidos, backend, cuentas, búsqueda y filtros por etiqueta.
