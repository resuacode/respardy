import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { buildCategory, buildGame, buildQuestion, play } from '../../domain/__fixtures__/builders'
import type { Action, Game } from '../../domain'
import { QuestionModal } from './QuestionModal'
import { ModalHarness } from './ModalHarness'

const select = { type: 'selectCell', categoryId: 'c1', value: 100 } as const

function open(game: Game, onAction = vi.fn(() => true)) {
  const state = play(game, [select])
  render(<ModalHarness game={game} state={state} onAction={onAction as (a: Action) => boolean} />)
  return onAction
}

describe('QuestionModal', () => {
  it('US1-2: muestra el enunciado en un diálogo con nombre accesible', () => {
    open(buildGame())
    expect(
      screen.getByRole('dialog', { name: 'Pregunta de Categoría c1 por 100' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Pregunta de 100')).toBeInTheDocument()
  })

  it('US1-3: la respuesta no está hasta pulsar «Revelar respuesta»', async () => {
    open(buildGame())
    expect(screen.queryByText('Respuesta')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Revelar respuesta' }))
    expect(screen.getByText('Respuesta')).toBeInTheDocument()
  })

  it('FR-005: las opciones se ven desde el principio y la correcta solo al revelar', async () => {
    const game = buildGame({
      categories: [
        buildCategory('c1', [100, 200], {
          questions: [
            buildQuestion(100, {
              type: 'choice',
              options: ['Uno', 'Dos'],
              correctIndex: 1,
            } as never),
            buildQuestion(200),
          ],
        }),
        buildCategory('c2'),
      ],
    })
    open(game)
    const list = screen.getByRole('list', { name: 'Opciones' })
    expect(list.querySelectorAll('li')).toHaveLength(2)
    expect(screen.queryByText(/correcta/i)).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Revelar respuesta' }))
    expect(screen.getByText(/correcta: Dos/i)).toBeInTheDocument()
  })

  it('FR-005: el tiempo es el de la pregunta o, si no, el de la partida', () => {
    open(buildGame({ settings: { penalizeWrong: false, allowSteal: false, timerDefault: 45 } }))
    expect(screen.getByRole('timer')).toHaveTextContent('45 s')
  })

  it('FR-005: usa el tiempo de la pregunta si lo tiene', () => {
    const game = buildGame({
      categories: [
        buildCategory('c1', [100, 200], {
          questions: [buildQuestion(100, { timeLimit: 12 }), buildQuestion(200)],
        }),
        buildCategory('c2'),
      ],
    })
    open(game)
    expect(screen.getByRole('timer')).toHaveTextContent('12 s')
  })

  it('Acierto y Fallo envían la acción del dominio', async () => {
    const onAction = open(buildGame())
    await userEvent.click(screen.getByRole('button', { name: 'Acierto' }))
    expect(onAction).toHaveBeenCalledWith({ type: 'markCorrect' })
    await userEvent.click(screen.getByRole('button', { name: 'Fallo' }))
    expect(onAction).toHaveBeenCalledWith({ type: 'markWrong' })
  })

  it('FR-017: Escape no cierra el diálogo', async () => {
    open(buildGame())
    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('no se muestra sin casilla activa', () => {
    const game = buildGame()
    render(
      <QuestionModal
        game={game}
        state={play(game, [])}
        revealed={false}
        onReveal={() => {}}
        onAction={() => true}
      />,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('004 FR-006: la solución depende de la prop revealed y el botón llama a onReveal', async () => {
    const game = buildGame()
    const state = play(game, [select])
    const onReveal = vi.fn()
    const props = { game, state, onAction: () => true, onReveal }
    const { rerender } = render(<QuestionModal {...props} revealed={false} />)
    expect(screen.queryByText('Respuesta')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Revelar respuesta' }))
    expect(onReveal).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Respuesta')).not.toBeInTheDocument()
    rerender(<QuestionModal {...props} revealed />)
    expect(screen.getByText('Respuesta')).toBeInTheDocument()
  })
})
