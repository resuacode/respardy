import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buildCategory, buildGame, buildTeam, play } from '../../domain/__fixtures__/builders'
import { Standings } from './Standings'
import { renderPlay, resetPlay } from './testUtils'

const game = buildGame({
  rows: [100],
  categories: [buildCategory('c1', [100]), buildCategory('c2', [100]), buildCategory('c3', [100])],
  teams: [buildTeam('a'), buildTeam('b'), buildTeam('c')],
})
const select = (categoryId: string) => ({ type: 'selectCell', categoryId, value: 100 }) as const
// A y B puntúan 100, C 0 → empate en el 1.º puesto
const finished = play(game, [
  select('c1'),
  { type: 'markCorrect' },
  select('c2'),
  { type: 'markCorrect' },
  select('c3'),
  { type: 'skip' },
])

describe('Standings', () => {
  it('US5-1/2: tabla ordenada con empates en la misma posición', () => {
    render(<Standings game={game} state={finished} onUndo={() => {}} onNewGame={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Clasificación' })).toBeInTheDocument()
    const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1)
    const cells = rows.map((r) =>
      within(r)
        .getAllByRole('cell')
        .map((c) => c.textContent),
    )
    expect(cells).toEqual([
      ['1', 'Equipo A', '100'],
      ['1', 'Equipo B', '100'],
      ['3', 'Equipo C', '0'],
    ])
  })

  it('US5-3/4: Deshacer y Nueva partida llaman a sus acciones', async () => {
    const onUndo = vi.fn()
    const onNewGame = vi.fn()
    render(<Standings game={game} state={finished} onUndo={onUndo} onNewGame={onNewGame} />)
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    await userEvent.click(screen.getByRole('button', { name: 'Nueva partida' }))
    expect(onUndo).toHaveBeenCalled()
    expect(onNewGame).toHaveBeenCalled()
  })
})

describe('PlayPage: fin de partida', () => {
  beforeEach(() => resetPlay())

  it('US5-1/3/4: al agotar las casillas aparece la clasificación, se puede deshacer y reiniciar', async () => {
    renderPlay(buildGame({ rows: [100], categories: [buildCategory('c1', [100])] }))
    await userEvent.click(screen.getByRole('button', { name: 'Categoría c1 100' }))
    await userEvent.click(screen.getByRole('button', { name: 'Acierto' }))
    expect(screen.getByRole('heading', { name: 'Clasificación' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(screen.queryByRole('heading', { name: 'Clasificación' })).not.toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Acierto' }))
    await userEvent.click(screen.getByRole('button', { name: 'Nueva partida' }))
    expect(screen.getByRole('button', { name: 'Categoría c1 100' })).toBeEnabled()
  })
})
