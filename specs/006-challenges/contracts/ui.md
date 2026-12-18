# Contrato de interfaz: reto

Textos en español; nombres accesibles neutros (nunca el secreto ni la respuesta).

## Pantalla de juego (`#/jugar`)

Región «Reto» dentro del modal de la pregunta:

| Elemento                 | Texto / nombre                                                                                                    | Cuándo                                        |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Etiqueta de tipo + regla | «Imitación: sonido, voz o personaje» · «Dibujo: sin hablar ni escribir letras o números» · «Mímica: sin hablar»   | siempre                                       |
| Quién actúa              | «Actúa: Nombre (Equipo)» / «Actúa: Equipo»                                                                        | siempre (en robo, «Roba: …» de la 002)        |
| Fase                     | `role="status"`: «Preparación» · «En marcha» · «Juicio»                                                           | siempre                                       |
| Temporizador             | `role="timer"` (`TimerView`)                                                                                      | siempre; corre solo en «En marcha»            |
| «Empezar»                | botón                                                                                                             | preparación                                   |
| «Terminar ya»            | botón                                                                                                             | en marcha                                     |
| Selector «Quién actúa»   | `select` con los miembros y «Sin indicar»                                                                         | preparación, categoría colectiva con miembros |
| «Acierto» / «Fallo»      | botones                                                                                                           | solo en juicio (no robo)                      |
| «Revelar respuesta»      | botón                                                                                                             | solo en juicio                                |
| «Saltar»                 | botón                                                                                                             | siempre                                       |
| Aviso de secreto         | `role="note"`: «El secreto solo se ve en la ventana del presentador. Ábrela con «Abrir ventana del presentador».» | siempre que no esté revelado                  |
| Secreto revelado         | encabezado «Secreto» + texto grande                                                                               | tras revelar                                  |

### Pizarra (solo dibujo)

- `role="group"` «Pizarra» con un `<svg role="img">` de nombre «Pizarra de dibujo»; botones «Deshacer trazo» y «Borrar todo»; en preparación y juicio la pizarra está bloqueada (`aria-disabled`) y los botones deshabilitados. El nombre es «Deshacer trazo» (no «Deshacer») para no confundirlo con el «Deshacer» de la partida del pie.
- Texto de ayuda: «Dibuja con el ratón, el dedo o un lápiz. Sin puntero, dibuja en papel.»

## Ventana del presentador (`#/presentador`)

- Mismos controles de fase (`ChallengeControls`), el estado de la fase y el temporizador.
- Bloque «Respuesta (privada)» del reto: «Ver secreto» (con la advertencia «Asegúrate de que esta ventana no se proyecta») → muestra «Secreto: …» y la respuesta; «Ocultar secreto» lo oculta. Estado local; oculto por defecto.
- Sin pantalla de juego conectada: sin controles del reto, aviso de la 004.

## Teclado

Todos los controles son `button`/`select` nativos: se alcanzan con el tabulador, con foco visible y se activan con Enter/Espacio. El trazo requiere puntero.
