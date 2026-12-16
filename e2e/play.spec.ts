import { expect, test } from '@playwright/test'

test('SC-008: jugar una casilla y comprobar el marcador', async ({ page }) => {
  await page.goto('./#/editor')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'Importar partida de muestra' }).click()
  await page.getByRole('button', { name: 'Jugar Cumpleaños de Lucía' }).click()

  await expect(page.getByRole('list', { name: 'Marcador' })).toBeVisible()
  await expect(page.getByRole('listitem', { name: 'Equipo Rojo: 0 puntos, turno' })).toBeVisible()

  await page.getByRole('button', { name: 'Cultura general 100' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByText('Lisboa')).toHaveCount(0)
  await page.getByRole('button', { name: 'Revelar respuesta' }).click()
  await expect(page.getByText('Lisboa')).toBeVisible()
  await page.getByRole('button', { name: 'Acierto' }).click()

  await expect(page.getByRole('listitem', { name: 'Equipo Rojo: 100 puntos' })).toBeVisible()
  await expect(page.getByRole('listitem', { name: 'Equipo Azul: 0 puntos, turno' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Cultura general 100, usada' })).toBeDisabled()

  await page.reload()
  await expect(page.getByRole('listitem', { name: 'Equipo Rojo: 100 puntos' })).toBeVisible()
})
