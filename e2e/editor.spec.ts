import { expect, test } from '@playwright/test'

test('crear una partida mínima, jugar una casilla y comprobar el marcador', async ({ page }) => {
  await page.goto('./#/editor')
  await page.evaluate(() => localStorage.clear())
  await page.reload()

  await page.getByRole('button', { name: 'Nueva partida' }).click()
  await expect(page.getByRole('button', { name: 'Jugar' })).toBeDisabled()

  await page.getByRole('textbox', { name: 'Título' }).fill('Mi primera partida')
  // dos filas: se quita la 3 (sin contenido, no pide confirmación)
  await page.getByRole('button', { name: 'Quitar fila 3' }).click()
  await page
    .getByRole('group', { name: 'Pregunta de 200' })
    .getByRole('textbox', { name: 'Enunciado' })
    .fill('¿Capital de Francia?')
  await page
    .getByRole('group', { name: 'Pregunta de 100' })
    .getByRole('textbox', { name: 'Enunciado' })
    .fill('¿Capital de Portugal?')
  await page
    .getByRole('group', { name: 'Pregunta de 100' })
    .getByRole('textbox', { name: 'Respuesta' })
    .fill('Lisboa')

  await expect(page.getByRole('region', { name: 'Resumen de errores' })).toContainText(
    'La partida es válida',
  )
  await page.getByRole('button', { name: 'Jugar' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Mi primera partida' })).toBeVisible()
  await expect(page.getByRole('listitem', { name: 'Equipo 1: 0 puntos, turno' })).toBeVisible()
  await page.getByRole('button', { name: 'Categoría 1 100' }).click()
  await expect(page.getByText('Lisboa')).toHaveCount(0)
  await page.getByRole('button', { name: 'Revelar respuesta' }).click()
  await expect(page.getByText('Lisboa')).toBeVisible()
  await page.getByRole('button', { name: 'Acierto' }).click()

  await expect(page.getByRole('listitem', { name: /Equipo 1: 100 puntos/ })).toBeVisible()

  // la partida en curso y el borrador sobreviven a recargar
  await page.reload()
  await expect(page.getByRole('listitem', { name: /Equipo 1: 100 puntos/ })).toBeVisible()
  await page.goto('./#/editor')
  await expect(page.getByRole('link', { name: 'Editar Mi primera partida' })).toBeVisible()
})
