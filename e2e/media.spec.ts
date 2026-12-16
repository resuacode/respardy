import { expect, test, type Page } from '@playwright/test'

const ANSWER = 'Respuesta secreta'

const question = (points: number, extra: object) => ({
  points,
  prompt: `Pregunta de ${points}`,
  answer: `${ANSWER} ${points}`,
  ...extra,
})

/** Partida de prueba con medios propios (sin internet ni YouTube). */
const game = {
  schemaVersion: 1,
  id: 'media-e2e',
  title: 'Prueba multimedia',
  rows: [100, 200, 300, 400],
  teams: [
    { id: 'rojo', name: 'Equipo Rojo', color: '#d62828' },
    { id: 'azul', name: 'Equipo Azul', color: '#1d4ed8' },
  ],
  categories: [
    {
      id: 'medios',
      name: 'Medios',
      mode: 'team',
      questions: [
        question(100, {
          type: 'audio',
          media: { kind: 'file', src: 'media/prueba-tono.wav', start: 1, end: 3 },
        }),
        question(200, {
          type: 'audio',
          media: { kind: 'file', src: 'media/prueba-tono.wav', start: 1, end: 7 },
          revealSteps: [2, 4, 6],
        }),
        question(300, { type: 'image', src: 'media/prueba-imagen.svg' }),
        question(400, {
          type: 'audio',
          media: { kind: 'file', src: 'media/no-existe.wav', start: 0, end: 3 },
        }),
      ],
    },
  ],
  settings: { penalizeWrong: false, allowSteal: false, timerDefault: 120 },
}

/** Importa la partida en el editor y la abre en la pantalla de juego. */
export async function openGame(page: Page, data: object = game) {
  await page.goto('./#/editor')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByLabel('Archivo JSON').setInputFiles({
    name: 'partida.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(data)),
  })
  await page.getByRole('button', { name: 'Jugar Prueba multimedia' }).click()
  await expect(page.getByRole('list', { name: 'Marcador' })).toBeVisible()
}

test('US1: reproducir un fragmento de audio propio, pararse en el fin y repetirlo', async ({
  page,
}) => {
  await openGame(page)
  await page.getByRole('button', { name: 'Medios 100' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText(/Pulsa Reproducir para empezar/)).toBeVisible()
  await expect(dialog.getByRole('status').filter({ hasText: 'Detenido' })).toBeVisible()

  await dialog.getByRole('button', { name: 'Reproducir' }).click()
  await expect(dialog.getByRole('status').filter({ hasText: 'Reproduciendo' })).toBeVisible()
  await expect(dialog.getByRole('status').filter({ hasText: 'Fragmento terminado' })).toBeVisible({
    timeout: 5000,
  })

  await dialog.getByRole('button', { name: 'Repetir fragmento' }).click()
  await expect(dialog.getByRole('status').filter({ hasText: 'Reproduciendo' })).toBeVisible()
})

test('US2 y US3: el presentador controla la reproducción y las pistas desde su ventana', async ({
  context,
}) => {
  const juego = await context.newPage()
  await openGame(juego)
  const presentador = await context.newPage()
  await presentador.goto('./#/presentador')
  await expect(presentador.getByRole('status').first()).toHaveText('Conectado')

  await juego.getByRole('button', { name: 'Medios 200' }).click()
  const dialog = juego.getByRole('dialog')
  const region = presentador.getByRole('region', { name: 'Pregunta abierta' })
  const state = (page: Page | typeof dialog, text: string) =>
    page.getByRole('status').filter({ hasText: text })
  await expect(region.getByText('Pista 1 de 3')).toBeVisible()
  await expect(state(region, 'Detenido')).toBeVisible()

  // Un gesto en la pantalla de juego habilita el sonido; la pista 1 dura 1 s
  await dialog.getByRole('button', { name: 'Reproducir' }).click()
  await expect(state(dialog, 'Fragmento terminado')).toBeVisible()
  await expect(state(region, 'Fragmento terminado')).toBeVisible()

  // Siguiente pista desde el presentador: se ve en ambas y continúa hasta el segundo 4
  await region.getByRole('button', { name: 'Siguiente pista' }).click()
  await expect(dialog.getByText('Pista 2 de 3')).toBeVisible()
  await expect(region.getByText('Pista 2 de 3')).toBeVisible()
  await expect(state(dialog, 'Fragmento terminado')).toBeVisible()

  // Repetir (3 s), pausar y reanudar desde el presentador
  await region.getByRole('button', { name: 'Repetir fragmento' }).click()
  await expect(state(dialog, 'Reproduciendo')).toBeVisible()
  await region.getByRole('button', { name: 'Pausar' }).click()
  await expect(state(dialog, 'En pausa')).toBeVisible()
  await expect(state(region, 'En pausa')).toBeVisible()
  await region.getByRole('button', { name: 'Reproducir' }).click()
  await expect(state(dialog, 'Reproduciendo')).toBeVisible()

  // Al saltar la pregunta, la siguiente empieza detenida
  await presentador.getByRole('button', { name: 'Saltar' }).click()
  await expect(dialog).toHaveCount(0)
  await juego.getByRole('button', { name: 'Medios 100' }).click()
  await expect(state(juego.getByRole('dialog'), 'Detenido')).toBeVisible()
  await expect(state(region, 'Detenido')).toBeVisible()
})

test('US4: la imagen se ve y un archivo inexistente muestra el error sin romper la partida', async ({
  context,
}) => {
  const juego = await context.newPage()
  await openGame(juego)
  const presentador = await context.newPage()
  await presentador.goto('./#/presentador')
  await expect(presentador.getByRole('status').first()).toHaveText('Conectado')

  await juego.getByRole('button', { name: 'Medios 300' }).click()
  const imagen = juego.getByRole('img', { name: 'Imagen de la pregunta' })
  await expect(imagen).toBeVisible()
  await expect
    .poll(() => imagen.evaluate((el) => (el as unknown as { naturalWidth: number }).naturalWidth))
    .toBeGreaterThan(0)
  await presentador.getByRole('button', { name: 'Saltar' }).click()

  await juego.getByRole('button', { name: 'Medios 400' }).click()
  const region = presentador.getByRole('region', { name: 'Pregunta abierta' })
  await expect(juego.getByRole('dialog').getByRole('alert')).toContainText(
    'No se ha podido cargar el audio',
  )
  await expect(region.getByRole('alert')).toContainText('No se ha podido cargar el audio')
  await expect(juego.getByRole('dialog').getByRole('button', { name: 'Reintentar' })).toBeVisible()

  // Se puede puntuar igualmente desde el presentador
  await presentador.getByRole('button', { name: 'Acierto' }).click()
  for (const page of [juego, presentador]) {
    await expect(
      page.getByRole('listitem', { name: /Equipo (Rojo|Azul): 400 puntos/ }),
    ).toBeVisible()
  }
})

test('US5: la respuesta de una pregunta multimedia no está en la pantalla de juego hasta revelar', async ({
  context,
}) => {
  const juego = await context.newPage()
  await openGame(juego)
  const presentador = await context.newPage()
  await presentador.goto('./#/presentador')
  await expect(presentador.getByRole('status').first()).toHaveText('Conectado')

  await juego.getByRole('button', { name: 'Medios 100' }).click()
  const region = presentador.getByRole('region', { name: 'Pregunta abierta' })
  await expect(region.getByText(`${ANSWER} 100`)).toBeVisible()
  await juego.getByRole('dialog').getByRole('button', { name: 'Reproducir' }).click()
  await expect(juego.getByText(`${ANSWER} 100`)).toHaveCount(0)

  await presentador.getByRole('button', { name: 'Revelar respuesta' }).click()
  await expect(juego.getByText(`${ANSWER} 100`)).toBeVisible()
  await expect(
    juego.getByRole('dialog').getByRole('button', { name: 'Repetir fragmento' }),
  ).toBeEnabled()
})

test('teclado: «Reproducir» se alcanza con el tabulador y se acciona con Enter', async ({
  page,
}) => {
  await openGame(page)
  await page.getByRole('button', { name: 'Medios 100' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeFocused()
  const boton = dialog.getByRole('button', { name: 'Reproducir' })
  for (let i = 0; i < 12 && (await boton.and(page.locator(':focus')).count()) === 0; i++)
    await page.keyboard.press('Tab')
  await expect(boton).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dialog.getByRole('status').filter({ hasText: 'Reproduciendo' })).toBeVisible()
})
