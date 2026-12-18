import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { buildCategory, buildGame, buildQuestion, play } from '../../domain/__fixtures__/builders'
import type { Question } from '../../domain'
import { QuestionBody } from './QuestionBody'
import { ModalHarness } from './ModalHarness'
import { EngineProvider } from '../media/engineContext'
import { createFakeFactory } from '../../media/testUtils'

const challenge: Question = buildQuestion(100, {
  type: 'challenge',
  kind: 'mime',
  secret: 'Pingüino',
} as never)
const video: Question = buildQuestion(100, {
  type: 'video',
  media: { kind: 'file', src: 'media/a.mp4' },
} as never)

describe('QuestionBody: el reto (006)', () => {
  it('el reto muestra el enunciado y ya no el marcador «próximamente»', () => {
    render(<QuestionBody question={challenge} revealed={false} />)
    expect(screen.getByText('Pregunta de 100')).toBeInTheDocument()
    expect(screen.queryByText(/próximamente/i)).not.toBeInTheDocument()
  })

  it('el secreto no aparece sin revelar y sí al revelar', () => {
    const { rerender } = render(<QuestionBody question={challenge} revealed={false} />)
    expect(screen.queryByText(/Pingüino/)).not.toBeInTheDocument()
    rerender(<QuestionBody question={challenge} revealed />)
    expect(screen.getByRole('heading', { name: 'Secreto' })).toBeInTheDocument()
    expect(screen.getByText('Pingüino')).toBeInTheDocument()
  })

  it('una pregunta de vídeo se puntúa con los botones habituales', async () => {
    const game = buildGame({
      categories: [
        buildCategory('c1', [100, 200], { questions: [video, buildQuestion(200)] }),
        buildCategory('c2'),
      ],
    })
    const state = play(game, [{ type: 'selectCell', categoryId: 'c1', value: 100 }])
    const actions: unknown[] = []
    render(
      <EngineProvider value={createFakeFactory().factory}>
        <ModalHarness game={game} state={state} onAction={(a) => !!actions.push(a)} />
      </EngineProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Acierto' }))
    expect(actions).toEqual([{ type: 'markCorrect' }])
  })
})
