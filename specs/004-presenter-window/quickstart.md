# Quickstart: Ventana de presentador

## Automático

```sh
npm test            # protocolo, controladores, store y UI
npm run e2e         # incluye e2e/presenter.spec.ts (dos páginas, mismo contexto)
npm run lint && npm run typecheck && npm run coverage
```

## Manual

1. `npm run dev`; en `#/editor` importa la partida de muestra y pulsa «Jugar».
2. En la pantalla de juego pulsa «Abrir ventana del presentador» (o abre `#/presentador` en otra ventana).
3. Elige una casilla: en la ventana del presentador se ve la respuesta y, en las de opciones, la correcta; en la proyectada no.
4. Pulsa «Fallo» en el presentador, elige equipo que roba, luego «Acierto»: marcador igual en ambas.
5. Pulsa «Revelar respuesta» en el presentador: la solución aparece en la proyectada.
6. Recarga cada ventana, ciérrala y reábrela, abre una segunda `#/jugar` (modo aviso → «Tomar el control»): ver US3.
