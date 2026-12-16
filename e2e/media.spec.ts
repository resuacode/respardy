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
