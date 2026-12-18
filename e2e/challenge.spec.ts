import { expect, test, type Page } from '@playwright/test'

const SECRET = 'Pingüino-e2e'

const challenge = (points: number, kind: string, extra: object = {}) => ({
  type: 'challenge',
  points,
  kind,
  prompt: `Reto de ${points}`,
  secret: `${SECRET}-${points}`,
  timeLimit: 3,
  ...extra,
})

/** Partida de prueba con un reto de cada tipo y tiempos cortos. */
const game = {
  schemaVersion: 1,
  id: 'challenge-e2e',
  title: 'Prueba de retos',
  rows: [100, 200, 300],
  teams: [
    { id: 'rojo', name: 'Equipo Rojo', color: '#d62828', members: ['Ana', 'Luis'] },
    { id: 'azul', name: 'Equipo Azul', color: '#1d4ed8' },
  ],
  categories: [
    {
      id: 'retos',
      name: 'Retos',
      mode: 'team',
      questions: [challenge(100, 'mime'), challenge(200, 'drawing'), challenge(300, 'imitation')],
    },
  ],
  settings: { penalizeWrong: false, allowSteal: false, timerDefault: 30 },
}

async function openGame(page: Page) {
  await page.goto('./#/editor')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByLabel('Archivo JSON').setInputFiles({
    name: 'partida.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(game)),
  })
  await page.getByRole('button', { name: 'Jugar Prueba de retos' }).click()
  await expect(page.getByRole('list', { name: 'Marcador' })).toBeVisible()
}

async function twoWindows(context: import('@playwright/test').BrowserContext) {
  const juego = await context.newPage()
  await openGame(juego)
  const presentador = await context.newPage()
  await presentador.goto('./#/presentador')
  await expect(presentador.getByRole('status').first()).toHaveText('Conectado')
  return { juego, presentador }
}

test('US1, US2, US6: un reto de mímica completo, dirigido desde el presentador', async ({
  context,
}) => {
  const { juego, presentador } = await twoWindows(context)
  await juego.getByRole('button', { name: 'Retos 100' }).click()
  const dialog = juego.getByRole('dialog')
  const region = presentador.getByRole('region', { name: 'Pregunta abierta' })

  // Preparación: el secreto no está en la pantalla de juego, ni en el presentador sin pedirlo
  await expect(dialog.getByRole('status')).toHaveText('Preparación')
  await expect(dialog.getByText(/Mímica/)).toBeVisible()
  await expect(juego.getByText(SECRET)).toHaveCount(0)
  await expect(region.getByText(SECRET)).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: 'Acierto' })).toHaveCount(0)

  await region.getByRole('button', { name: 'Ver secreto' }).click()
  await expect(region.getByText(`Secreto: ${SECRET}-100`)).toBeVisible()
  await expect(juego.getByText(SECRET)).toHaveCount(0)

  // Elegir quién actúa y empezar desde el presentador
  await region.getByRole('combobox', { name: 'Quién actúa' }).selectOption('Luis')
  await expect(dialog.getByText('Actúa: Luis (Equipo Rojo)')).toBeVisible()
  await region.getByRole('button', { name: 'Empezar' }).click()
  await expect(dialog.getByRole('status')).toHaveText('En marcha')
  await expect(juego.getByText(SECRET)).toHaveCount(0)

  // El tiempo (3 s) se agota solo y se pasa al juicio en las dos ventanas
  await expect(dialog.getByRole('status')).toHaveText('Juicio', { timeout: 6000 })
  await expect(region.getByText('Juicio')).toBeVisible()
  await expect(juego.getByText(SECRET)).toHaveCount(0)

  // Revelar y acertar desde el presentador
  await presentador.getByRole('button', { name: 'Revelar respuesta' }).click()
  await expect(dialog.getByRole('heading', { name: 'Secreto' })).toBeVisible()
  await expect(dialog.getByText(`${SECRET}-100`)).toBeVisible()
  await presentador.getByRole('button', { name: 'Acierto' }).click()
  for (const page of [juego, presentador])
    await expect(page.getByRole('listitem', { name: /Equipo Rojo: 100 puntos/ })).toBeVisible()
})

test('US5: reto de dibujo con ratón real, deshacer, borrar y pizarra bloqueada en el juicio', async ({
  page,
}) => {
  await openGame(page)
  await page.getByRole('button', { name: 'Retos 200' }).click()
  const dialog = page.getByRole('dialog')
  const board = dialog.getByRole('img', { name: 'Pizarra de dibujo' })
  const lines = board.locator('polyline')

  const draw = async (dx: number) => {
    const box = (await board.boundingBox())!
    await page.mouse.move(box.x + 50 + dx, box.y + 50)
    await page.mouse.down()
    await page.mouse.move(box.x + 150 + dx, box.y + 120, { steps: 5 })
    await page.mouse.move(box.x + 250 + dx, box.y + 60, { steps: 5 })
    await page.mouse.up()
  }

  // En preparación no se dibuja
  await draw(0)
  await expect(lines).toHaveCount(0)

  await dialog.getByRole('button', { name: 'Empezar' }).click()
  await draw(0)
  await draw(60)
  await expect(lines).toHaveCount(2)
  await dialog.getByRole('button', { name: 'Deshacer trazo' }).click()
  await expect(lines).toHaveCount(1)
  await dialog.getByRole('button', { name: 'Borrar todo' }).click()
  await expect(lines).toHaveCount(0)
  await draw(0)
  await expect(lines).toHaveCount(1)

  // En el juicio el dibujo queda visible y bloqueado
  await dialog.getByRole('button', { name: 'Terminar ya' }).click()
  await expect(dialog.getByRole('status')).toHaveText('Juicio')
  await draw(100)
  await expect(lines).toHaveCount(1)
  await expect(dialog.getByRole('button', { name: 'Deshacer trazo' })).toBeDisabled()

  // Saltar cierra la casilla y descarta la pizarra
  await dialog.getByRole('button', { name: 'Saltar' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('Recargar la pantalla de juego devuelve el reto a «Preparación» sin guardar nada nuevo', async ({
  page,
}) => {
  await openGame(page)
  await page.getByRole('button', { name: 'Retos 300' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Empezar' }).click()
  await expect(page.getByRole('dialog').getByRole('status')).toHaveText('En marcha')
  const keys = await page.evaluate(() => Object.keys(localStorage).sort())
  expect(keys.every((k) => k.startsWith('respardy:'))).toBe(true)
  expect(keys).toEqual(['respardy:drafts:v1', 'respardy:play:v2'])
  await page.reload()
  await expect(page.getByRole('dialog').getByRole('status')).toHaveText('Preparación')
  await expect(page.getByText(SECRET)).toHaveCount(0)
})
