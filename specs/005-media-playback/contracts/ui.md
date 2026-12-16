# Contrato: interfaz de reproducción

Textos y nombres accesibles (español). Los mismos controles (`MediaControls`) en la pantalla de juego y en la ventana del presentador.

| Elemento                              | Cuándo                                      | Nombre / texto                                                                                                                              |
| ------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Grupo del reproductor                 | audio / vídeo / imagen                      | `role="group"` «Reproductor de audio», «Reproductor de vídeo», «Imagen de la pregunta» (nunca la respuesta)                                 |
| Botón principal                       | `status !== 'playing'` / `playing`          | «Reproducir» / «Pausar»                                                                                                                     |
| Botón                                 | audio y vídeo                               | «Repetir fragmento»                                                                                                                         |
| Botón                                 | audio con pistas; desactivado en la última  | «Siguiente pista»                                                                                                                           |
| Indicador de pista                    | audio con pistas                            | «Pista k de N»                                                                                                                              |
| Estado (`role="status"`)              | siempre                                     | «Detenido», «Reproduciendo», «En pausa», «Fragmento terminado»                                                                              |
| Ayuda de autoplay (`role="note"`)     | `idle` en la pantalla de juego              | «Pulsa Reproducir para empezar: el navegador no deja iniciar el sonido solo.»                                                               |
| Aviso de bloqueo (`role="alert"`)     | `blocked`                                   | «El navegador ha bloqueado el sonido. Pulsa «Reproducir» una vez en la pantalla de juego; después podrás controlarlo desde el presentador.» |
| Error (`role="alert"`) + «Reintentar» | `status === 'error'`                        | mensajes de R7 de [research](../research.md)                                                                                                |
| Imagen                                | imagen                                      | `<img alt="Imagen de la pregunta">`; solo «Reintentar» si falla                                                                             |
| Cubierta del vídeo de YouTube         | todo estado salvo `playing`; audio, siempre | tarjeta opaca con «Audio» / «Vídeo en pausa» / «Vídeo listo»; sin título ni identificador                                                   |

La ventana del presentador muestra los controles y el estado, sin reproductor, y los desactiva con «Desconectado» (como los demás). En la pantalla de juego los controles están dentro del diálogo de la pregunta, tras el enunciado.
