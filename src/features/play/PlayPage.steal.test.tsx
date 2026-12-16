import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildGame } from '../../domain/__fixtures__/builders'
import { renderPlay, resetPlay } from './testUtils'

describe('PlayPage: robo', () => {
  beforeEach(() => resetPlay())

  it('US3-3: el equipo que roba suma los puntos y la casilla queda usada', async () => {
    renderPlay(
      buildGame({ settings: { penalizeWrong: false, allowSteal: true, timerDefault: 30 } }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Categoría c1 100' }))
    await userEvent.click(screen.getByRole('button', { name: 'Fallo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Equipo B' }))
    await userEvent.click(screen.getByRole('button', { name: 'Acierto' }))
    expect(screen.getByRole('listitem', { name: /Equipo B: 100 puntos/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Categoría c1 100, usada' })).toBeDisabled()
  })

  it('US3-4: saltar cierra la casilla sin puntuar', async () => {
    renderPlay()
    await userEvent.click(screen.getByRole('button', { name: 'Categoría c1 100' }))
    await userEvent.click(screen.getByRole('button', { name: 'Saltar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('listitem', { name: /Equipo A: 0 puntos/ })).toBeInTheDocument()
  })
})
