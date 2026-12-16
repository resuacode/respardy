import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildGame } from '../../domain/__fixtures__/builders'
import { renderPlay, resetPlay } from './testUtils'

describe('PlayPage: jugar una casilla', () => {
  beforeEach(() => resetPlay())

  it('US1-4: elegir, revelar y acertar suma puntos, deshabilita la casilla y pasa el turno', async () => {
    renderPlay()
    await userEvent.click(screen.getByRole('button', { name: 'Categoría c1 100' }))
    await userEvent.click(screen.getByRole('button', { name: 'Revelar respuesta' }))
    await userEvent.click(screen.getByRole('button', { name: 'Acierto' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    const board = screen.getByRole('list', { name: 'Marcador' })
    expect(
      within(board).getByRole('listitem', { name: 'Equipo A: 100 puntos' }),
    ).toBeInTheDocument()
    expect(
      within(board).getByRole('listitem', { name: 'Equipo B: 0 puntos, turno' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Categoría c1 100, usada' })).toBeDisabled()
  })

  it('US1-5: un fallo con penalización resta los puntos', async () => {
    renderPlay(
      buildGame({ settings: { penalizeWrong: true, allowSteal: false, timerDefault: 30 } }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Categoría c1 200' }))
    await userEvent.click(screen.getByRole('button', { name: 'Fallo' }))
    expect(screen.getByRole('listitem', { name: 'Equipo A: -200 puntos' })).toBeInTheDocument()
  })
})
