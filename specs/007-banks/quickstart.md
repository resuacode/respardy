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

## Resultados (informe de la implementación)

**Comprobado al final**: `npm test` (697 tests; 5 pasadas limpias seguidas tras subir el timeout), `npm run coverage` (dominio ≥ 90 %, `src/domain/` sin ningún cambio), `npm run lint`, `npm run typecheck`, `npm run validate:banks`, `npm run build`, `npm run e2e` (22 tests, 8 de `e2e/banks.spec.ts`), `npm run format` y `npm run format:check`.

### Tests vistos en rojo antes de implementar (y por qué razón)

| Tests                                                                                      | Rojo visto                                       | Calidad del rojo                                                                                                                                 |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `downloadFile` (T002)                                                                      | `downloadFile is not a function`                 | aserción real                                                                                                                                    |
| `Dialog` (T003)                                                                            | módulo inexistente                               | débil: no falló ninguna aserción                                                                                                                 |
| `bankOps`, `bankOps.export`, `bankImport`, `catalog`, `bankStore`, `bankCheck` (T006–T011) | módulos inexistentes                             | débil: no falló ninguna aserción; el verde posterior sí encontró un error de mi propio test (nombre «Cat x»)                                     |
| Contenido de `includedBanks` (T009/T018)                                                   | `0 >= 2` falso                                   | aserción real, hasta crear los bancos                                                                                                            |
| `BankDetail`, `BankPicker`, `EditorPage.banks` (T026–T028)                                 | 11 de 12 fallaban con componentes vacíos (stubs) | real; **«nunca muestra respuestas ni secretos» pasaba en vacío** con el stub, así que solo lo respalda el verde posterior                        |
| e2e principal, preguntas sueltas y exceso (T029)                                           | no existía «Añadir desde un banco»               | real (para poder compilar tuve que crear stubs vacíos de `BankDetail` y `BankPicker`: `tsc -b` falla si el test importa un módulo que no existe) |
| `BankPicker.import` (6) y e2e de importar (T035–T036)                                      | no existía «Archivo de banco»                    | real                                                                                                                                             |
| `SaveBankDialog` (7), integración «Guardar como banco» (1) y e2e de guardar (T038–T040)    | stub vacío / botón inexistente                   | real                                                                                                                                             |

### Tests que NO se vieron en rojo

- `src/features/banks/keyboard.test.tsx` (3), y los e2e de teclado, «sin conexión» y «los medios existen» (T042–T043): pasaron a la primera porque el `Dialog` ya cumplía lo que comprueban.
- La validación negativa de `validate:banks` (un banco roto) se comprobó **a mano** con un `banks/roto.json` temporal; lo automático es `bankCheck.test.ts`, que no ejecuta el script como proceso.
- La regresión del orden de Tab de la 003 la detectó un test **existente** (`keyboard.test.tsx` del editor), no uno nuevo.
- T050 (recorrido del quickstart con `npm run dev`): hecho después con un script desechable de Playwright contra el servidor de desarrollo (no a mano): los 7 pasos pasan, sin errores de consola. Un FALLO inicial en la reproducción fue de mi script (no esperaba al estado); repetido esperando, audio y vídeo reproducen y terminan.

### Decisiones tomadas sin consultar

1. **Generador de medios en Node (`scripts/generate-bank-media.mjs`), no en Python** como decía el plan: el ffmpeg de Playwright solo decodifica MJPEG, así que los fotogramas se dibujan en un canvas de Chromium y se codifican a WebM VP9. Audio WAV y SVG sintetizados; todo CC0 y sin material de terceros. **No hay YouTube** en los bancos incluidos (no puedo verificar licencias desde aquí).
2. **Categoría marcador**: al añadir desde un banco se retira la categoría vacía sin tocar de un borrador nuevo (si no, la partida nunca sería jugable sin borrarla a mano). Se avisa y se añadió a la spec (FR-006a).
3. **Los botones de banco van en una barra bajo el resumen de errores**, no en la cabecera: ponerlos tras «Exportar» rompía el orden de Tab fijado por la 003.
4. **Sin conexión**: los bancos sí funcionan; **los archivos de audio/vídeo no** si no se han cargado antes (no hay service worker; lo comprobé con un e2e desechable). Corregí la spec (FR-010, SC-004) en vez de prometer más. Si queréis medios 100 % offline, hace falta un service worker o empaquetar los medios (otra feature).
5. `Dialog` propio (no `<dialog>` nativo) y `ConfirmDialog` intacto; `tsconfig.node.json` pasa a `moduleResolution: bundler` para que `scripts/` importe `src/domain`; `downloadFile` extraído de `downloadGame`; `fileNameFor` admite un nombre por defecto («banco.json»).
6. El aviso de importación cita el **título** del banco (no el id).
7. Timeout de 20 s en los tests de componentes pesados (`vi.setConfig`): con 5 s fallaban de forma intermitente (≈ 1 de cada 3 pasadas) cuando la máquina iba cargada.
8. La spec 003 decía «bancos (004)»: corregido a 007.
