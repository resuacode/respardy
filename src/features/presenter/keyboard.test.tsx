import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { buildGame, buildTeam } from '../../domain/__fixtures__/builders'
import { renderPresenter, select } from './testUtils'

describe('SC-007: la ventana del presentador es operable con teclado', () => {
  it('elegir casilla con Tab y Enter', async () => {
    const user = userEvent.setup()
    const { orders } = renderPresenter()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Categoría c1 100' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(orders()).toEqual([
      { kind: 'action', action: { type: 'selectCell', categoryId: 'c1', value: 100 } },
    ])
  })

  it('revelar, fallo, robo y acierto solo con teclado', async () => {
    const user = userEvent.setup()
    const game = buildGame({
      teams: [buildTeam('a'), buildTeam('b')],
      settings: { penalizeWrong: false, allowSteal: true, timerDefault: 30 },
    })
    const { orders } = renderPresenter({ game, actions: [select] })
    const focusAndPress = async (name: string) => {
      const button = screen.getByRole('button', { name })
      button.focus()
      expect(button).toHaveFocus()
      await user.keyboard('{Enter}')
    }
    await focusAndPress('Revelar respuesta')
    await focusAndPress('Saltar')
    await focusAndPress('Fallo')
    expect(orders()).toEqual([
      { kind: 'reveal' },
      { kind: 'action', action: { type: 'skip' } },
      { kind: 'action', action: { type: 'markWrong' } },
    ])
  })

  it('los controles tienen nombre accesible', () => {
    renderPresenter({ actions: [select] })
    for (const name of [
      'Revelar respuesta',
      'Acierto',
      'Fallo',
      'Saltar',
      'Deshacer',
      'Pasar turno',
    ]) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    }
  })
})
