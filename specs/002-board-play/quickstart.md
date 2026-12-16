# Quickstart: validar la pantalla de juego

## Prerrequisitos

`npm install`. Rama `002-board-play`.

## Automático

```bash
npm test            # store, persistencia y componentes
npm run coverage    # el dominio sigue ≥ 90 %
npm run lint && npm run typecheck && npm run format:check
npm run e2e         # juega una casilla y comprueba el marcador
```

## Manual (≈2 min)

1. `npm run dev` y abrir `http://localhost:5173/respardy/#/jugar`.
2. Comprobar tablero (categorías × filas), marcador a 0 y el primer equipo resaltado.
3. Elegir una casilla ⇒ modal con enunciado y temporizador; la respuesta no se ve.
4. "Revelar respuesta" ⇒ aparece; "Acierto" ⇒ el equipo suma, casilla deshabilitada, turno al siguiente.
5. "Deshacer" ⇒ todo vuelve atrás. Recargar (F5) ⇒ el estado se conserva.
6. Abrir una casilla de reto ⇒ enunciado y marcador de posición, sin secreto (el audio, el vídeo y la imagen se reproducen desde la 005).
7. Agotar casillas ⇒ clasificación con empates; "Nueva partida" reinicia.
8. Probar con solo teclado (Tab/Enter) y a pantalla completa (F11).
