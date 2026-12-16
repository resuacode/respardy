# Quickstart: validar la reproducción multimedia

## Automático (sin internet)

```bash
npm test            # unitarios y de componentes (motor falso)
npm run e2e         # incluye e2e/media.spec.ts con public/media/prueba-tono.wav
npm run coverage    # dominio ≥ 90 %
```

## Manual

1. `npm run dev`. En `#/editor`, importa la partida de muestra y crea (o edita) una pregunta de audio con `src: media/prueba-tono.wav`, `start: 1`, `end: 7`, `revealSteps: [3, 5, 7]`. Pulsa «Jugar».
2. Abre `#/presentador` en otra ventana. Abre la casilla.
3. En la pantalla de juego ves «Pulsa Reproducir…» y silencio. Pulsa «Reproducir» en el presentador antes de pulsarlo en la pantalla: debe aparecer el aviso de bloqueo (en navegadores que lo exijan). Pulsa «Reproducir» en la pantalla de juego: suena hasta el segundo 3 y se detiene («Pista 1 de 3»).
4. Desde el presentador: «Siguiente pista» (continúa hasta el 5), «Pausar», «Reproducir», «Repetir fragmento».
5. «Revelar respuesta» muestra la solución solo en la pantalla de juego.
6. Cambia el `src` a un archivo inexistente: aparece el error en ambas ventanas, «Reintentar» está disponible y «Acierto» funciona.
7. YouTube (requiere internet): pregunta de vídeo con un `videoId` real; el vídeo se ve solo mientras suena, sin título visible al pausar; con `videoId` inexistente, error claro.
