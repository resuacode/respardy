import { expect, test, type Page } from '@playwright/test'

/** Lista de partidas limpia y una partida nueva abierta en el editor. */
async function newDraft(page: Page) {
  await page.goto('./#/editor')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'Nueva partida' }).click()
  await expect(page.getByRole('button', { name: 'Añadir desde un banco' })).toBeVisible()
}

/** Abre el selector, elige un banco y añade las categorías indicadas enteras. */
async function addCategories(page: Page, bank: string, categories: string[]) {
  await page.getByRole('button', { name: 'Añadir desde un banco' }).click()
  const dialog = page.getByRole('dialog', { name: 'Añadir desde un banco' })
  await dialog.getByRole('button', { name: bank, exact: true }).click()
  for (const name of categories) {
    await dialog
      .getByRole('group', { name, exact: true })
      .getByRole('checkbox', { name: 'Seleccionar toda la categoría' })
      .check()
  }
  await dialog.getByRole('button', { name: 'Añadir al borrador' }).click()
  await expect(dialog).toBeHidden()
}

test('elegir banco → añadir al borrador → jugar (con audio y vídeo propios)', async ({ page }) => {
  await newDraft(page)
  await expect(page.getByRole('button', { name: 'Jugar' })).toBeDisabled()

  await addCategories(page, 'Cultura general', ['Geografía'])
  await expect(
    page.getByRole('status', { name: 'Resultado de añadir desde un banco' }),
  ).toContainText('Añadida 1 categoría y 3 preguntas; se ha retirado 1 categoría vacía')
  await addCategories(page, 'Fiesta multimedia', ['Al oído', 'En movimiento', 'Retos'])
  await expect(page.getByRole('button', { name: 'Jugar' })).toBeEnabled()

  await page.getByRole('button', { name: 'Jugar' }).click()
  await expect(page.getByRole('list', { name: 'Marcador' })).toBeVisible()

  // pregunta abierta del banco: revelar y puntuar
  await page.getByRole('button', { name: 'Geografía 100' }).click()
  await expect(page.getByText('París')).toHaveCount(0)
  await page.getByRole('button', { name: 'Revelar respuesta' }).click()
  await expect(page.getByText('París')).toBeVisible()
  await page.getByRole('button', { name: 'Acierto' }).click()
  await expect(page.getByRole('listitem', { name: /Equipo 1: 100 puntos/ })).toBeVisible()

  // audio y vídeo de archivo propio: se reproducen
  for (const cell of ['Al oído 100', 'En movimiento 100']) {
    await page.getByRole('button', { name: cell }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Reproducir' }).click()
    await expect(dialog.getByRole('status').filter({ hasText: 'Reproduciendo' })).toBeVisible()
    await page.getByRole('button', { name: 'Saltar' }).click()
  }
})

test('preguntas sueltas: el resumen avisa de lo que queda por completar', async ({ page }) => {
  await newDraft(page)
  await page.getByRole('button', { name: 'Añadir desde un banco' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Cultura general', exact: true }).click()
  const ciencia = dialog.getByRole('group', { name: 'Ciencia', exact: true })
  await ciencia.getByRole('checkbox', { name: /^100 ·/ }).check()
  await ciencia.getByRole('checkbox', { name: /^400 ·/ }).check()
  await dialog.getByRole('button', { name: 'Añadir al borrador' }).click()
  await expect(
    page.getByRole('status', { name: 'Resultado de añadir desde un banco' }),
  ).toContainText('Añadida 1 categoría y 2 preguntas; 1 por completar')
  await expect(page.getByRole('button', { name: 'Jugar' })).toBeDisabled()
})

test('con más preguntas marcadas que filas no se añade nada', async ({ page }) => {
  await newDraft(page)
  await page.getByRole('button', { name: 'Añadir desde un banco' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Cultura general', exact: true }).click()
  await dialog
    .getByRole('group', { name: 'Ciencia', exact: true })
    .getByRole('checkbox', { name: 'Seleccionar toda la categoría' })
    .check()
  await dialog.getByRole('button', { name: 'Añadir al borrador' }).click()
  await expect(dialog.getByRole('alert')).toContainText(
    'La partida tiene 3 filas: marca como máximo 3 preguntas de «Ciencia» (has marcado 4)',
  )
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('group', { name: 'Categoría 1' })).toBeVisible()
})
