import { expect, test } from '@playwright/test'

test('US1: el presentador juzga y revela desde su ventana sin desvelar la respuesta', async ({
  context,
}) => {
  const juego = await context.newPage()
  await juego.goto('./#/editor')
  await juego.evaluate(() => localStorage.clear())
  await juego.reload()
  await juego.getByRole('button', { name: 'Importar partida de muestra' }).click()
  await juego.getByRole('button', { name: 'Jugar Cumpleaños de Lucía' }).click()
  await expect(juego.getByRole('list', { name: 'Marcador' })).toBeVisible()

  const presentador = await context.newPage()
  await presentador.goto('./#/presentador')
  await expect(presentador.getByRole('status').first()).toHaveText('Conectado')
  await expect(presentador.getByRole('note')).toHaveText('Vista del presentador: no proyectar')

  // Se abre la casilla en la pantalla de juego; la respuesta solo se ve en la del presentador
  await juego.getByRole('button', { name: 'Cultura general 100' }).click()
  const region = presentador.getByRole('region', { name: 'Pregunta abierta' })
  await expect(region.getByText('Lisboa')).toBeVisible()
  await expect(juego.getByText('Lisboa')).toHaveCount(0)

  // Fallo → robo → revelar → acierto, todo desde el presentador
  await presentador.getByRole('button', { name: 'Fallo' }).click()
  await presentador
    .getByRole('group', { name: 'Equipo que roba' })
    .getByRole('button', { name: 'Equipo Azul' })
    .click()
  await expect(juego.getByText('Lisboa')).toHaveCount(0)
  await presentador.getByRole('button', { name: 'Revelar respuesta' }).click()
  await expect(juego.getByText('Lisboa')).toBeVisible()
  await presentador.getByRole('button', { name: 'Acierto' }).click()

  for (const page of [juego, presentador]) {
    await expect(page.getByRole('listitem', { name: /Equipo Azul: 100 puntos/ })).toBeVisible()
    await expect(page.getByRole('listitem', { name: /Equipo Rojo: 0 puntos/ })).toBeVisible()
  }
})

test('US2: elegir casilla, saltar y deshacer desde la ventana del presentador', async ({
  context,
}) => {
  const juego = await context.newPage()
  await juego.goto('./#/editor')
  await juego.evaluate(() => localStorage.clear())
  await juego.reload()
  await juego.getByRole('button', { name: 'Importar partida de muestra' }).click()
  await juego.getByRole('button', { name: 'Jugar Cumpleaños de Lucía' }).click()

  const presentador = await context.newPage()
  await presentador.goto('./#/presentador')
  await expect(presentador.getByRole('status').first()).toHaveText('Conectado')

  await presentador.getByRole('button', { name: 'Cultura general 100' }).click()
  await expect(juego.getByRole('dialog')).toBeVisible()
  await expect(presentador.getByRole('timer')).toContainText(' s')

  await presentador.getByRole('button', { name: 'Saltar' }).click()
  await expect(juego.getByRole('dialog')).toHaveCount(0)
  await expect(juego.getByRole('button', { name: 'Cultura general 100, usada' })).toBeDisabled()

  await presentador.getByRole('button', { name: 'Deshacer' }).click()
  await expect(
    juego.getByRole('button', { name: 'Cultura general 100', exact: true }),
  ).toBeEnabled()
})

test('US3: recargas, cierre del presentador y segunda pantalla de juego', async ({ context }) => {
  const juego = await context.newPage()
  await juego.goto('./#/editor')
  await juego.evaluate(() => localStorage.clear())
  await juego.reload()
  await juego.getByRole('button', { name: 'Importar partida de muestra' }).click()
  await juego.getByRole('button', { name: 'Jugar Cumpleaños de Lucía' }).click()
  await expect(juego.getByRole('list', { name: 'Marcador' })).toBeVisible()

  let presentador = await context.newPage()
  await presentador.goto('./#/presentador')
  await expect(presentador.getByRole('status').first()).toHaveText('Conectado')
  await presentador.getByRole('button', { name: 'Cultura general 100' }).click()
  await presentador.getByRole('button', { name: 'Revelar respuesta' }).click()
  await expect(juego.getByText('Lisboa')).toBeVisible()

  // Recargar la pantalla de juego: la pregunta sigue abierta, la respuesta vuelve a estar oculta
  await juego.reload()
  await expect(juego.getByRole('dialog')).toBeVisible()
  await expect(juego.getByText('Lisboa')).toHaveCount(0)
  await expect(presentador.getByText('Respuesta oculta al público')).toBeVisible({ timeout: 8000 })
  await expect(presentador.getByRole('status').first()).toHaveText('Conectado')

  // Cerrar y reabrir el presentador: recupera la pregunta sola
  await presentador.close()
  presentador = await context.newPage()
  await presentador.goto('./#/presentador')
  await expect(presentador.getByRole('region', { name: 'Pregunta abierta' })).toBeVisible()

  // Recargar el presentador
  await presentador.reload()
  await expect(presentador.getByRole('region', { name: 'Pregunta abierta' })).toBeVisible()

  // Segunda pantalla de juego: aviso y «Tomar el control»
  const otra = await context.newPage()
  await otra.goto('./#/jugar')
  await expect(otra.getByRole('alert')).toContainText('La partida ya está abierta en otra ventana')
  await otra.getByRole('button', { name: 'Tomar el control' }).click()
  await expect(otra.getByRole('dialog')).toBeVisible()
  await expect(juego.getByRole('alert')).toContainText('La partida ya está abierta en otra ventana')
  // El presentador sigue al nuevo líder
  await presentador.getByRole('button', { name: 'Saltar' }).click()
  await expect(otra.getByRole('dialog')).toHaveCount(0)
})
