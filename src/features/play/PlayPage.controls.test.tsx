import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { renderPlay, resetPlay } from './testUtils'

describe('PlayPage: controles', () => {
  beforeEach(() => resetPlay())

  it('US2-1: los controles están visibles también con el modal abierto', async () => {
    renderPlay()
    await userEvent.click(screen.getByRole('button', { name: 'Categoría c1 100' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Pasar turno' })).toBeVisible()
    expect(screen.getByRole('group', { name: 'Ajustar puntos' })).toBeVisible()
  })

  it('SC-003: Deshacer devuelve marcador, casilla y turno exactos', async () => {
    renderPlay()
    await userEvent.click(screen.getByRole('button', { name: 'Categoría c1 100' }))
    await userEvent.click(screen.getByRole('button', { name: 'Acierto' }))
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(screen.getByRole('listitem', { name: 'Equipo A: 0 puntos, turno' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Categoría c1 100' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeDisabled()
  })

  it('US2-4: Pasar turno avanza el resaltado', async () => {
    renderPlay()
    await userEvent.click(screen.getByRole('button', { name: 'Pasar turno' }))
    expect(screen.getByRole('listitem', { name: 'Equipo B: 0 puntos, turno' })).toBeInTheDocument()
  })

  it('US2-5: el ajuste manual cambia el marcador', async () => {
    renderPlay()
    await userEvent.type(screen.getByRole('spinbutton', { name: 'Puntos' }), '-100')
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(
      screen.getByRole('listitem', { name: 'Equipo A: -100 puntos, turno' }),
    ).toBeInTheDocument()
  })

  it('US2-6: un ajuste de 0 muestra el mensaje del dominio y no cambia nada', async () => {
    renderPlay()
    await userEvent.type(screen.getByRole('spinbutton', { name: 'Puntos' }), '0')
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/ajuste/i)
    expect(screen.getByRole('listitem', { name: 'Equipo A: 0 puntos, turno' })).toBeInTheDocument()
  })

  it('FR-014: Pasar turno con casilla abierta muestra el rechazo', async () => {
    renderPlay()
    await userEvent.click(screen.getByRole('button', { name: 'Categoría c1 100' }))
    await userEvent.click(screen.getByRole('button', { name: 'Pasar turno' }))
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
