import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { buildGame, buildTeam, play } from '../../domain/__fixtures__/builders'
import type { Action, Action as A, Game } from '../../domain'
import { QuestionModal } from './QuestionModal'

const select: A = { type: 'selectCell', categoryId: 'c1', value: 100 }
const settings = { penalizeWrong: false, allowSteal: true, timerDefault: 30 }

function open(game: Game, actions: A[], onAction = vi.fn(() => true)) {
  render(
    <QuestionModal
      game={game}
      state={play(game, actions)}
      onAction={onAction as (a: Action) => boolean}
    />,
  )
  return onAction
}

describe('QuestionModal: robo y saltar', () => {
  it('US3-1: sin robo permitido no hay selector tras un fallo', () => {
    open(buildGame(), [select, { type: 'markWrong' }])
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument() // la casilla se cerró
  })

  it('US3-2: tras un fallo solo se ofrecen los equipos candidatos', async () => {
    const game = buildGame({ settings, teams: [buildTeam('a'), buildTeam('b'), buildTeam('c')] })
    const onAction = open(game, [select, { type: 'markWrong' }])
    const group = screen.getByRole('group', { name: 'Equipo que roba' })
    expect(
      within(group)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Equipo B', 'Equipo C'])
    expect(screen.queryByRole('button', { name: 'Acierto' })).not.toBeInTheDocument()
    await userEvent.click(within(group).getByRole('button', { name: 'Equipo C' }))
    expect(onAction).toHaveBeenCalledWith({ type: 'steal', teamId: 'c' })
  })

  it('US3-5: no ofrece equipos que ya han fallado', () => {
    const game = buildGame({ settings, teams: [buildTeam('a'), buildTeam('b'), buildTeam('c')] })
    open(game, [
      select,
      { type: 'markWrong' },
      { type: 'steal', teamId: 'b' },
      { type: 'markWrong' },
    ])
    const group = screen.getByRole('group', { name: 'Equipo que roba' })
    expect(
      within(group)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Equipo C'])
  })

  it('US3-3: con el robo en curso se puntúa con Acierto', () => {
    const game = buildGame({ settings })
    open(game, [select, { type: 'markWrong' }, { type: 'steal', teamId: 'b' }])
    expect(screen.queryByRole('group', { name: 'Equipo que roba' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Acierto' })).toBeInTheDocument()
  })

  it('US3-4: Saltar envía la acción skip', async () => {
    const onAction = open(buildGame(), [select])
    await userEvent.click(screen.getByRole('button', { name: 'Saltar' }))
    expect(onAction).toHaveBeenCalledWith({ type: 'skip' })
  })

  it('Saltar también está disponible mientras se espera un robo', async () => {
    const onAction = open(buildGame({ settings }), [select, { type: 'markWrong' }])
    await userEvent.click(screen.getByRole('button', { name: 'Saltar' }))
    expect(onAction).toHaveBeenCalledWith({ type: 'skip' })
  })
})
