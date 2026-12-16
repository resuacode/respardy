# Research: Reproducción multimedia

## R1. Quién reproduce y quién manda

**Decisión**: reproduce solo la pantalla de juego con el control (líder, 004). El presentador envía órdenes `media` y ve el estado en la instantánea; no carga ningún medio ni emite sonido.
**Por qué**: es la ventana proyectada y la fuente de verdad (FR-009, FR-016); una segunda reproducción en el portátil duplicaría sonido y desincronizaría.
**Alternativa**: reproducir en ambas con sincronización de tiempos; complejidad y deriva sin beneficio.

## R2. Un único camino para los controles

**Decisión**: los botones de la pantalla de juego llaman a `mediaCommand(...)` del store, el mismo método que aplica las órdenes del presentador. El store guarda una _petición_ (`{id, kind}`) que el reproductor monta y ejecuta, y el reproductor informa del estado real con `reportPlayback`.
**Por qué**: un solo flujo para probar y para mantener (FR-004/FR-008 con los mismos efectos). El estado publicado es el real (si el navegador bloquea, no se miente con «Reproduciendo»).
**Alternativa**: estado optimista en el store; muestra «Reproduciendo» aunque el navegador haya bloqueado el sonido.

## R3. `playback` fuera de `rev`; protección frente a órdenes obsoletas

**Decisión**: `playback` no sube `rev` (como `timeLeft`). Cambios de pregunta, acción que cambia la casilla activa, `init/start/resume/newGame` reinician `playback`. Las órdenes `media` llevan `baseRev` como todas (descarta las de antes de un cambio de pregunta o de revelar) y «Siguiente pista» lleva además `fromStep`: solo se aplica si la pista actual sigue siendo esa. «Reproducir», «Pausar», «Repetir» y «Reintentar» son idempotentes o inocuas.
**Por qué**: si el fin natural del fragmento subiera `rev`, un «Acierto» enviado un instante después se rechazaría sin motivo. Con `fromStep`, dos pulsaciones de «Siguiente pista» desde dos ventanas no se saltan una pista (FR-009, US2.4).
**Reinicio con acciones que no cambian la casilla** (`adjustScore`, `passTurn`, el fallo que abre el robo): la reproducción **no** se reinicia (se compara la casilla activa antes y después). `revealed` sí sigue reiniciándose como en la 004.

## R4. Motor y controlador del fragmento

**Decisión**: `MediaEngine { play(): Promise<'started'|'blocked'>, pause(), seek(s), time(), destroy() }` más eventos `onEnded` y `onError(mensaje)`. El **controlador** (`createClipController`) conoce `{start, limit}` (que cambia con la pista), consulta `engine.time()` cada 100 ms mientras suena y pausa al llegar al límite (estado `ended`, posición = límite).
**Por qué**: el mismo bucle sirve para archivo y YouTube (el parámetro `end` de YouTube no se puede cambiar por pista y `timeupdate` solo llega cada ~250 ms). Se prueba con motor falso y `vi.useFakeTimers`.
**Semántica**:

- «Reproducir» desde `idle` o `ended`: salta al inicio y suena; desde `paused`: continúa.
- «Repetir fragmento»: salta al inicio y suena, con el límite de la pista actual.
- «Siguiente pista» (k→k+1): sube el límite; si estaba `ended` o `playing`, **continúa** desde donde terminó la pista anterior sin repetir lo ya oído (así «descubre más audio»); si estaba `idle` o `paused`, solo cambia el límite.
- Sin `end` en un archivo propio: se llega hasta el `ended` nativo del elemento.
- Las pistas (`revealSteps`) son marcas absolutas en segundos dentro del fragmento: el límite de la pista k es `revealSteps[k]`. **Decisión propia**: con pistas, el último paso es el máximo audible aunque `end` sea mayor (el editor ya exige `paso ≤ fin`); sin pistas, se llega a `end`.

## R5. Autoplay

**Decisión**: nunca se reproduce solo. Al abrir la pregunta el reproductor está `idle` con el botón «Reproducir» y el texto «Pulsa Reproducir para empezar: el navegador no deja iniciar el sonido solo.» Si una **orden remota** llega a una pantalla que aún no ha recibido ningún gesto, `play()` se rechaza (`NotAllowedError`, o en YouTube no llega a `playing` en 1,5 s): `playback.blocked = true`, estado `paused`, y ambas ventanas muestran «El navegador ha bloqueado el sonido. Pulsa «Reproducir» una vez en la pantalla de juego; después podrás controlarlo desde el presentador.» (FR-003, FR-011). Un clic en el botón de la pantalla de juego (gesto real) lo desbloquea y limpia `blocked`.
**Por qué**: los navegadores de escritorio exigen activación del usuario _en esa página_ y un mensaje por `BroadcastChannel` no la da; una vez habilitada, la activación «pegajosa» permite las órdenes siguientes.
**Alternativa**: pedir un clic «Activar sonido» al abrir `#/jugar`; es una fricción permanente en el caso sin audio y no explica nada al presentador.
**No verificado**: el comportamiento exacto de autoplay en Safari y la existencia de `onAutoplayBlocked` en la API de YouTube (no he podido confirmarlo en la documentación); por eso la detección en YouTube se apoya en el tiempo de espera y no en ese evento.

## R6. YouTube: modo sin título y sin cookies

**Decisión**: iframe creado por `YT.Player` con `host: 'https://www.youtube-nocookie.com'` y `playerVars`: `controls:0, rel:0, modestbranding:1, disablekb:1, fs:0, iv_load_policy:3, cc_load_policy:0, playsinline:1, origin`. El iframe lleva `pointer-events:none` y `title="Reproductor de vídeo"` (neutro), y se sitúa **bajo una cubierta opaca** en todos los estados menos `playing` (en audio, siempre tapado). El script `iframe_api` se carga bajo demanda con tiempo de espera de 10 s.
**Por qué**: el dominio `youtube-nocookie.com` no guarda cookies de seguimiento hasta que se reproduce; `controls=0` y `pointer-events:none` evitan la interacción con la interfaz de YouTube. El título que YouTube pinta sobre el vídeo al cargar, al pausar y al pasar el ratón **no se puede desactivar con parámetros**, de ahí la cubierta: es la única garantía de que no se filtra en pausa o carga.
**Límites aceptados** (documentados en la spec): puede verse un instante el título al empezar a sonar; el vídeo se tapa al pausar (se muestra una tarjeta «Vídeo en pausa»); no se puede garantizar cero cookies; el contenido del vídeo puede revelar la respuesta.
**Alternativa**: iframe sin API (`start`/`end` en la URL); no permite pausar, repetir sin recargar, ni detectar errores.

## R7. Fallos de carga

**Decisión**: tres orígenes, un mismo estado `error` con mensaje en español (`playback.error`): (1) elemento multimedia/imagen: evento `error` → «No se ha podido cargar el archivo de audio/vídeo/imagen. Comprueba que existe y que el formato es compatible.»; (2) YouTube: `onError` (2, 5, 100, 101, 150) → «El vídeo de YouTube no está disponible o no permite reproducirse aquí.»; (3) sin conexión o script bloqueado/lento (> 10 s) → «No se ha podido conectar con YouTube. Comprueba la conexión a internet.» «Reintentar» recrea el motor. El error no toca el dominio: `Acierto`, `Fallo`, `Saltar`, `Revelar` siguen activos.

## R8. Privacidad (nombres accesibles y DOM)

**Decisión**: textos y nombres fijos y neutros: «Reproductor de audio/vídeo», «Imagen de la pregunta» (`alt`), controles del reproductor. Nada del `answer`, de `src` ni del `videoId` entra en texto ni en nombres accesibles; el nombre del archivo solo aparece en el atributo `src` del elemento (no es texto ni nombre accesible; quien crea la pregunta debería usar nombres neutros). El presentador ve el mismo estado, no ve el medio.
**Test**: con respuestas «reconocibles» y `src` con la respuesta, `document.body.textContent` y el árbol accesible de la pantalla de juego no la contienen antes de revelar.

## R9. Teclado y proyector

**Decisión**: botones nativos `<button>` (tabulador, Enter/Espacio) con foco visible y tamaño grande; el estado se anuncia con `role="status"`; los errores con `role="alert"`. Sin atajos nuevos (los de la 002/004 no cambian). El foco del modal sigue en el diálogo; el botón «Reproducir» es el primero del reproductor.

## R10. Medios de prueba para e2e

**Decisión**: `public/media/prueba-tono.wav` (tono de 440 Hz, 8 s, 8 kHz mono, ~64 KB, generado por un script puntual) y `public/media/prueba-imagen.svg` (<1 KB). Los usan el e2e y los tests de integración; no tienen derechos. Se despliegan con el sitio (peso despreciable).
**Alternativa**: interceptar rutas con Playwright; no prueba el servicio real del archivo.

## R11. Dominio y enmienda constitucional

**Decisión**: sin cambios en `src/domain/` ni enmienda; el esquema ya valida fuente, fragmento y pistas (003).
