# Contrato: UI de bancos

Todo en español; nombres accesibles = textos visibles.

## Editor del borrador (`#/editor/:id`)

Barra «Bancos de preguntas» (grupo accesible) justo debajo del resumen de errores y encima del formulario (no en la cabecera, para no alterar el orden de Tab de la 003: Jugar → Exportar → enlaces del resumen): botones **«Añadir desde un banco»** y **«Guardar como banco»**, y debajo una región `role="status"` «Resultado de añadir desde un banco».

## Diálogo «Añadir desde un banco» (`role="dialog"`, nombre «Añadir desde un banco»)

- **Lista** (`<ul>` con nombre «Bancos disponibles»): por banco, un botón con el título como nombre, y debajo descripción, «N categorías · M preguntas» y la etiqueta **«Importado»** si procede. Botón **«Importar banco…»** (abre el selector de archivos; entrada oculta con nombre «Archivo de banco»). Texto fijo: «Los bancos importados duran hasta que recargues la página».
- **Detalle** (encabezado con el título del banco, botón **«Volver a los bancos»**): por categoría un `fieldset` con leyenda = nombre y: casilla **«Seleccionar toda la categoría»** (indeterminada si hay parte), y por pregunta una casilla con nombre `{valor} · {tipo}: {enunciado}`. Botón primario **«Añadir al borrador»** (deshabilitado sin selección) y **«Cerrar»**.
- **Avisos**: errores de importación y de exceso en `role="alert"` (lista con ubicación y mensaje); resultado correcto → el diálogo se cierra y la página muestra el aviso en `role="status"`.
- Teclado: foco atrapado, Escape cierra sin cambios y devuelve el foco al botón de origen.

## Diálogo «Guardar como banco»

Campos «Título del banco» (obligatorio) y «Descripción (opcional)»; `fieldset` «Categorías» con una casilla por categoría (todas marcadas); botones **«Descargar banco»** y **«Cancelar»**. Errores de validación en `role="alert"`; éxito → descarga y cierre con aviso «Banco «X» guardado».

## Tipos de pregunta en texto

Abierta · Opciones · Audio · Vídeo · Imagen · Reto: imitación / dibujo / mímica.
