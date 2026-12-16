# Contrato de UI: Editor de partidas

Textos en español; los tests consultan por rol o nombre accesible.

## Rutas

`/editor` (lista) · `/editor/:id` (formulario). La portada enlaza con «Editor de partidas». `/jugar` conserva su contrato ([002](../../002-board-play/contracts/ui-contract.md)).

## Lista (`/editor`)

| Elemento             | Rol / nombre                                                                                                            |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Título               | `heading` 1 «Editor de partidas»                                                                                        |
| Partidas             | `list` «Partidas guardadas»; `listitem` con título, «N categorías», «N equipos», estado «Válida» o «N errores»          |
| Abrir                | `link` «Editar {título}»                                                                                                |
| Acciones por partida | `button` «Duplicar {título}», «Borrar {título}», «Exportar {título}», «Jugar {título}» (deshabilitado si tiene errores) |
| Nueva                | `button` «Nueva partida»                                                                                                |
| Importar             | `button` «Importar JSON» (abre `input[type=file]` con etiqueta «Archivo JSON»); `button` «Importar partida de muestra»  |
| Borrar               | `alertdialog` «¿Borrar «{título}»?» con `button` «Borrar» y «Cancelar»                                                  |
| Errores de import    | `alert` con `heading` «No se ha podido importar» y `list` de «{location}: {message}»                                    |
| Avisos               | `status` (datos ilegibles, copia por id repetido); `alert` si falla el guardado, con `button` «Exportar»                |
| Sin partidas         | texto «Aún no tienes partidas»                                                                                          |

## Formulario (`/editor/:id`)

| Elemento            | Rol / nombre                                                                                                                                                                                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cabecera            | `link` «Volver a la lista»; `heading` 1 con el título; `button` «Jugar» (`aria-disabled`/`disabled` con errores); `button` «Exportar»                                                                                                                                                 |
| Resumen             | `region` «Resumen de errores»: «La partida es válida» o «N errores» + `list` de `button` «{location}: {message}» que enfocan el campo                                                                                                                                                 |
| Título              | `textbox` «Título»                                                                                                                                                                                                                                                                    |
| Filas               | `group` «Valores de fila»: `spinbutton` «Valor de la fila {n}», `button` «Quitar fila {n}», `button` «Añadir fila»                                                                                                                                                                    |
| Equipos             | `group` «Equipos»: por equipo `group` «Equipo {n}» con `textbox` «Nombre», `textbox` «Color» + selector «Elegir color», miembros (`textbox` «Miembro {k}», «Quitar miembro {k}», «Subir/Bajar miembro {k}», «Añadir miembro»), `button` «Quitar equipo {n}», `button` «Añadir equipo» |
| Ajustes             | `group` «Ajustes»: `checkbox` «Penalizar fallos», `checkbox` «Permitir robo», `spinbutton` «Tiempo por defecto (s)»                                                                                                                                                                   |
| Categoría           | `group` «Categoría {n}»: `textbox` «Nombre», `combobox` «Modo» (Equipo / Individual), `button` «Quitar categoría {n}», `button` «Añadir categoría»                                                                                                                                    |
| Pregunta            | `group` «Pregunta de {valor}» dentro de la categoría; `combobox` «Tipo» (Abierta, Opciones, Audio, Vídeo, Imagen, Reto); `textbox` «Enunciado»; `textbox` «Respuesta»; `spinbutton` «Tiempo (s)»                                                                                      |
| Opciones            | por opción `textbox` «Opción {k}», `radio` «Correcta: opción {k}», `button` «Quitar opción {k}»; `button` «Añadir opción»                                                                                                                                                             |
| Medio (audio/vídeo) | `combobox` «Origen» (YouTube / Archivo o URL); `textbox` «ID de vídeo de YouTube» o «Archivo o URL»; `spinbutton` «Inicio (s)», «Fin (s)»; audio: `textbox` «Pasos de revelado (s, separados por comas)»                                                                              |
| Imagen              | `textbox` «Archivo o URL de la imagen»                                                                                                                                                                                                                                                |
| Reto                | `combobox` «Tipo de reto» (Imitación, Dibujo, Mímica); `textbox` «Secreto»                                                                                                                                                                                                            |
| Error de campo      | texto «Error: {message}» con `id` referenciado por `aria-describedby`; el control tiene `aria-invalid="true"`                                                                                                                                                                         |
| Aviso de guardado   | `status` «Guardado» / `alert` «No se está guardando…»                                                                                                                                                                                                                                 |
| Sustitución         | `alertdialog` «Hay una partida en curso» con `button` «Empezar partida nueva» y «Cancelar»                                                                                                                                                                                            |

## Reglas de comportamiento

1. Cada cambio llama a `validateGame` (nunca reglas de validez propias) y se guarda al instante.
2. Todo error del dominio se muestra en el ancla de su `path` (`anchorFor`); ningún error queda solo en el resumen.
3. «Jugar» solo actúa si no hay errores: `start(game)` (o reanudar si es idéntica) y navegar a `/jugar`.
4. Los diálogos atrapan el foco, se cierran con Escape (= Cancelar) y devuelven el foco al botón que los abrió.
5. Quitar una fila con contenido en alguna pregunta, o una categoría/equipo, pide confirmación.
