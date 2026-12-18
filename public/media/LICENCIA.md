# Licencia de los medios

## Medios de los bancos (`banco-*`)

Obra del proyecto Respardy, **dedicada al dominio público (CC0 1.0)**. Se sintetizan con
[`scripts/generate-bank-media.mjs`](../../scripts/generate-bank-media.mjs): tonos puros y figuras
geométricas, sin material de terceros ni fragmentos de obras existentes.

| Archivo                                                          | Contenido                                      |
| ---------------------------------------------------------------- | ---------------------------------------------- |
| `banco-escala-sube.wav`                                          | escala de do mayor ascendente, 8 notas         |
| `banco-notas-bajan.wav`                                          | tres notas descendentes                        |
| `banco-pitidos.wav`                                              | cinco pitidos iguales                          |
| `banco-cuadrados.webm`                                           | cuatro cuadrados que aparecen uno a uno        |
| `banco-circulo.webm`                                             | un círculo que cruza la pantalla y acaba verde |
| `banco-triangulo.webm`                                           | un triángulo que gira                          |
| `banco-figura-1.svg`, `banco-figura-2.svg`, `banco-figura-3.svg` | pentágono, hexágono y octógono                 |

## Medios de prueba (`prueba-*`)

Solo para los tests; los bancos no pueden usarlos (lo comprueba `npm run validate:banks`).
