import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { buildCategory, buildGame, buildTeam, play } from '../../domain/__fixtures__/builders'
import { QuestionModal } from './QuestionModal'
import { Scoreboard } from './Scoreboard'

const game = buildGame({
  categories: [buildCategory('c1', [100, 200], { mode: 'individual' }), buildCategory('c2')],
  teams: [buildTeam('a', { members: ['Ana', 'Bea'] }), buildTeam('b')],
})

describe('categorías individuales', () => {
  it('US4-2: el modal y el marcador indican el miembro al que le toca', () => {
    const state = play(game, [{ type: 'selectCell', categoryId: 'c1', value: 100 }])
    render(
      <>
        <Scoreboard game={game} state={state} />
        <QuestionModal game={game} state={state} onAction={() => true} />
      </>,
    )
    expect(screen.getAllByText('Responde: Ana')).toHaveLength(2)
  })

  it('US4-2: en la siguiente casilla de la categoría cambia el miembro', () => {
    const state = play(game, [
      { type: 'selectCell', categoryId: 'c1', value: 100 },
      { type: 'skip' },
      { type: 'passTurn' },
      { type: 'selectCell', categoryId: 'c1', value: 200 },
    ])
    render(<QuestionModal game={game} state={state} onAction={() => true} />)
    expect(screen.getByText('Responde: Bea')).toBeInTheDocument()
  })

  it('US4-3: en una categoría de equipo solo se muestra el equipo', () => {
    const state = play(game, [{ type: 'selectCell', categoryId: 'c2', value: 100 }])
    render(<QuestionModal game={game} state={state} onAction={() => true} />)
    expect(screen.getByText('Responde: Equipo A')).toBeInTheDocument()
  })

  it('un equipo sin miembros muestra solo el equipo', () => {
    const state = play(game, [
      { type: 'selectCell', categoryId: 'c2', value: 100 },
      { type: 'skip' },
      { type: 'selectCell', categoryId: 'c1', value: 100 },
    ])
    render(<QuestionModal game={game} state={state} onAction={() => true} />)
    expect(screen.getByText('Responde: Equipo B')).toBeInTheDocument()
  })
})
