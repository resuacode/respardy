# Research: Ventana de presentador

## R1. Canal entre ventanas

**Decisión**: `BroadcastChannel('respardy:sync:v1')` tras una interfaz `Transport` mínima (`post`, `subscribe`, `close`); en pruebas, un bus en memoria.
**Por qué**: nativo, sin servidor, mismo origen y perfil (justo lo que pide la spec), y no persiste nada (no toca el principio VI).
**Alternativas**: evento `storage` de `localStorage` (obligaría a escribir respuestas y órdenes en almacenamiento, contra FR-020 y VI); `window.opener`/`postMessage` (exige que la ventana la abra la otra, frágil al recargar); WebSocket/WebRTC (servidor o señalización, fuera de alcance).
**Sin soporte** (`typeof BroadcastChannel === 'undefined'`): `createTransport()` devuelve `null`; el presentador muestra «no puede sincronizarse» y la pantalla de juego funciona sola (FR-017).

## R2. Fuente de verdad y flujo

**Decisión**: la pantalla de juego («líder») publica instantáneas `{rev, game, state, revealed, timeLeft, timeTotal}`; el presentador solo pinta y envía órdenes. El líder aplica cada orden con `applyAction` (o `reveal`/`newGame`) y publica la nueva instantánea.
**Por qué**: un único escritor evita conflictos y reutiliza el dominio y la persistencia de la 002 (FR-012).
**Alternativa**: estado replicado en ambas ventanas con fusión; descartada por complejidad (YAGNI).

## R3. Órdenes obsoletas y concurrencia

**Decisión**: contador `rev` en el store, incrementado en cada cambio de partida, estado o «revelada» (no en el tiempo). Cada orden lleva el `rev` de la instantánea que vio el presentador; si no coincide con el actual, el líder responde `reject` con «La partida ha cambiado; revisa el estado e inténtalo de nuevo» y no aplica nada.
**Por qué**: dos presentadores (o un doble clic) podrían aplicar «Acierto» a la pregunta siguiente. Con `rev` la segunda orden se descarta de forma determinista (FR-016, edge case).
**Alternativa**: confiar en la validación del dominio; insuficiente (un «Acierto» sería válido en la pregunta siguiente).

## R4. «Revelada» y tiempo restante en el store

**Decisión**: `revealed` y `timeLeft` pasan al store de juego. `revealed` se reinicia en cualquier acción aplicada o cambio de partida. `Timer` sigue contando localmente (`useCountdown`) y vuelca el valor al store; el presentador pinta el valor recibido.
**Por qué**: el presentador debe poder revelar y ver el mismo tiempo (FR-006, FR-010). Contar solo en el líder garantiza que ambas ventanas coincidan.
**Alternativa**: reloj propio en el presentador desde una marca de tiempo; más lógica y riesgo de deriva, sin beneficio.

## R5. Privacidad de la respuesta

**Decisión**: la pantalla de juego solo renderiza la solución si `revealed`; las instantáneas se emiten solo a quien escucha en el canal y solo el presentador las procesa. Las ventanas de juego no se suscriben a instantáneas. Un test comprueba que el DOM de la pantalla de juego no contiene la respuesta antes de revelar, con el presentador conectado.
**Límite aceptado** (assumptions de la spec): el canal es del mismo origen; cualquier código o herramienta de ese origen podría leer los mensajes. Es una separación de presentación, no de seguridad.
**Alternativa**: enviar solo la pregunta activa con su respuesta y un tablero redactado; añade un modelo de vista más sin cambiar el límite de confianza. Se descarta por YAGNI.

## R6. Liderazgo (varias pantallas de juego)

**Decisión**: al montarse, una pantalla de juego envía `whois` y espera 300 ms una respuesta `leader`. Si llega, entra en modo pasivo (aviso + «Tomar el control»); si no, es líder y responde a `whois`. «Tomar el control» envía `takeover`: el líder anterior pasa a pasivo y el nuevo recarga la partida guardada (`resume()`, la 002 guarda en cada acción), así que no se pierde nada. Un líder que recibe `takeover` deja de publicar y de aceptar órdenes.
**Por qué**: cumple FR-015 y SC-006 sin elegir líder por reloj ni sorteo.
**Alternativa**: la ventana más reciente manda; se descarta porque una pestaña abierta por error quitaría el control al proyector.
**Caso límite**: si se abre el editor en otra ventana y se pulsa «Jugar» con un líder activo, la ventana nueva queda pasiva; «Tomar el control» recarga lo guardado (la partida nueva elegida en el editor). Se documenta, no se añade más lógica.

## R7. Conexión, desconexión y reconexión

**Decisión**: el presentador envía `hello` al montarse y el líder responde con una instantánea. El líder emite además un `heartbeat` (la propia instantánea) cada 2 s; si el presentador no recibe nada en 5 s, pasa a «Desconectado» y desactiva los controles. Al cerrar o pasar a pasivo, el líder emite `bye`. Una pantalla de juego que se recarga vuelve a ser líder y el presentador la recupera por el siguiente `heartbeat` (< 3 s, SC-004).
**Alternativa**: sin heartbeat (solo `bye`); no detecta cierres bruscos.

## R8. Dominio y enmienda constitucional

**Decisión**: sin cambios en `src/domain/` ni enmienda. `BroadcastChannel` no es almacenamiento; el principio V habla de «un único dispositivo», y las dos ventanas son del mismo equipo.

## R9. Rutas y apertura de la ventana

**Decisión**: `/presentador` en `HashRouter`. El botón «Abrir ventana del presentador» usa `window.open(location.href.split('#')[0] + '#/presentador', 'respardy-presentador')`; el nombre fijo reutiliza la ventana si ya existe.
