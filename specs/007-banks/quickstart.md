# Quickstart: validar la 007

## Prerrequisitos

`npm ci`; Chromium de Playwright instalado (`npx playwright install chromium`).

## Automático

```bash
npm test                 # lógica pura, script de validación, store, componentes
npm run coverage         # dominio ≥ 90 %
npm run lint && npm run typecheck
npm run validate:banks   # imprime ✔ por banco válido; sale con 1 si alguno falla
npm run build
npm run e2e              # incluye e2e/banks.spec.ts
npm run format && npm run format:check
```

Comprobación negativa de la validación: copiar un banco a `banks/roto.json`, romper una opción (`correctIndex: 9`), ejecutar `npm run validate:banks` y comprobar que cita archivo y ubicación en español y sale con error; borrar el archivo.

## Manual (≈ 3 min)

1. `npm run dev` → `#/editor` → «Nueva partida».
2. «Añadir desde un banco» → «Cultura general» → «Seleccionar toda la categoría» en una categoría → «Añadir al borrador»: aparece la categoría, la categoría vacía inicial desaparece y se avisa. «Jugar» está activo.
3. Repetir con «Fiesta multimedia»: marcar preguntas sueltas de audio, vídeo y reto → «Añadir al borrador». En «Jugar», reproducir el audio y el vídeo (también con la red cortada desde las herramientas de desarrollo tras cargar).
4. Marcar más preguntas de una categoría que filas tiene la partida: aviso de exceso y nada cambia.
5. «Guardar como banco» → título → «Descargar banco» → «Añadir desde un banco» → «Importar banco…» con ese archivo: aparece con «Importado». Importar un archivo de partida: mensaje «es una partida».
6. Recargar: el banco importado ya no está; los incluidos sí.
7. Todo con teclado: Tab, Espacio en casillas, Escape cierra y devuelve el foco.
