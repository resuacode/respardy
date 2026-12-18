# Quickstart: validar las dinámicas de reto

## Prerrequisitos

`npm ci`. Partida de muestra con un reto de cada tipo (se añade a `src/features/editor/sampleGame.json` o se importa en el editor).

## Pruebas automáticas

```bash
npm test                 # unitarios y de componentes (incluye src/challenge y features/challenge)
npm run coverage         # dominio ≥ 90 % (no cambia)
npm run e2e              # e2e/challenge.spec.ts: reto completo
npm run lint && npm run typecheck && npm run validate:banks && npm run build
npm run format && npm run format:check
```

## Recorrido manual

1. `npm run dev`, abrir `#/jugar` con la partida de muestra y «Abrir ventana del presentador».
2. Abrir una casilla de **Mímica**: la pantalla muestra tipo, regla, «Actúa: …», «Preparación» y «Empezar»; **no** el secreto (inspeccionar el DOM).
3. En el presentador: «Ver secreto» muestra el secreto; la pantalla de juego no cambia. «Ocultar secreto» lo oculta.
4. «Empezar» (en cualquiera): ambas pasan a «En marcha» y corre el tiempo. «Acierto»/«Fallo» y «Revelar respuesta» no están disponibles.
5. «Terminar ya» (o esperar): «Juicio». «Revelar respuesta» muestra el secreto en la proyectada. «Acierto» suma los puntos.
6. Abrir una casilla de **Dibujo**: en «En marcha» trazar con el ratón, «Deshacer trazo», «Borrar todo»; en «Juicio» ya no se puede dibujar.
7. Con robo activo: «Fallo» → elegir equipo que roba; el dibujo sigue visible.
8. Recargar `#/jugar` en mitad del reto: vuelve a «Preparación» con la pizarra vacía.
9. Comprobar en DevTools › Application que `localStorage` no tiene claves nuevas.
