# Quickstart: validar el editor de partidas

## Prerrequisitos

`npm install`. Rama `003-game-editor`.

## Automático

```bash
npm test            # operaciones, almacenamiento, stores y componentes
npm run coverage    # el dominio sigue ≥ 90 %
npm run lint && npm run typecheck && npm run format:check
npm run e2e         # crea una partida mínima, juega una casilla y comprueba el marcador
```

## Manual (≈4 min)

1. `npm run dev` y abrir `http://localhost:5173/respardy/#/editor`.
2. «Importar partida de muestra» ⇒ aparece en la lista; «Nueva partida» ⇒ formulario con estructura inicial y errores en los enunciados vacíos.
3. Rellenar enunciados: los errores desaparecen junto al campo y «Jugar» se habilita. Provocar errores (título vacío, color `rojo`, fila repetida, fragmento con inicio > fin) y comprobar mensaje junto al campo y resumen con enlaces.
4. Cambiar tipos de pregunta (opciones 2–6, audio, vídeo, imagen, reto) y comprobar los campos de cada uno.
5. Recargar ⇒ todo sigue. Duplicar, exportar, borrar y volver a importar el archivo exportado. Importar un JSON inválido ⇒ errores listados.
6. «Jugar» ⇒ `#/jugar` con la partida propia; marcar fallo con robo activo ⇒ «Robo» aparece solo tras el fallo. Volver al editor y «Jugar» con otra partida ⇒ diálogo de sustitución.
7. Operar todo solo con teclado.
