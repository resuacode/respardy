import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { buildGame, play } from '../../domain/__fixtures__/builders'
import { createInitialState } from '../../domain'
import { Board } from './Board'

const game = buildGame()

describe('Board', () => {
  it('US1-1: una cabecera por categoría y un botón por casilla', () => {
    render(<Board game={game} state={createInitialState(game)} onSelect={() => {}} />)
    expect(screen.getAllByRole('columnheader')).toHaveLength(2)
    expect(screen.getByRole('columnheader', { name: 'Categoría c1' })).toBeInTheDocument()
    expect(screen.getAllByRole('button')).toHaveLength(4)
    expect(screen.getByRole('button', { name: 'Categoría c1 100' })).toBeEnabled()
  })

  it('US1-6: las casillas usadas están deshabilitadas y se anuncian como usadas', async () => {
    const state = play(game, [
      { type: 'selectCell', categoryId: 'c1', value: 100 },
      { type: 'skip' },
    ])
    const onSelect = vi.fn()
    render(<Board game={game} state={state} onSelect={onSelect} />)
    const used = screen.getByRole('button', { name: 'Categoría c1 100, usada' })
    expect(used).toBeDisabled()
    await userEvent.click(used)
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('FR-001: elegir una casilla libre informa de categoría y valor', async () => {
    const onSelect = vi.fn()
    render(<Board game={game} state={createInitialState(game)} onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('button', { name: 'Categoría c2 200' }))
    expect(onSelect).toHaveBeenCalledWith('c2', 200)
  })
})
