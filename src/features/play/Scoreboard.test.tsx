import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { buildGame, play } from '../../domain/__fixtures__/builders'
import { createInitialState } from '../../domain'
import { Scoreboard } from './Scoreboard'

const game = buildGame()

describe('Scoreboard', () => {
  it('US1-1: un elemento por equipo con puntos y el turno marcado', () => {
    render(<Scoreboard game={game} state={createInitialState(game)} />)
    expect(screen.getByRole('list', { name: 'Marcador' })).toBeInTheDocument()
    const a = screen.getByRole('listitem', { name: 'Equipo A: 0 puntos, turno' })
    expect(a).toHaveAttribute('aria-current', 'true')
    const b = screen.getByRole('listitem', { name: 'Equipo B: 0 puntos' })
    expect(b).not.toHaveAttribute('aria-current')
  })

  it('el turno pasa al siguiente y los puntos negativos llevan signo', () => {
    const g = buildGame({ settings: { penalizeWrong: true, allowSteal: false, timerDefault: 30 } })
    const state = play(g, [
      { type: 'selectCell', categoryId: 'c1', value: 100 },
      { type: 'markWrong' },
    ])
    render(<Scoreboard game={g} state={state} />)
    expect(screen.getByRole('listitem', { name: 'Equipo A: -100 puntos' })).toBeInTheDocument()
    expect(screen.getByRole('listitem', { name: 'Equipo B: 0 puntos, turno' })).toBeInTheDocument()
  })
})
