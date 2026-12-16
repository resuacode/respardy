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

describe('QuestionBody: el reto aún no tiene dinámica (006)', () => {
  it('US6-3: el reto muestra el enunciado y un marcador de posición', () => {
    render(<QuestionBody question={challenge} revealed={false} />)
    expect(screen.getByText('Pregunta de 100')).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent(/próximamente/i)
  })

  it('US6-4: el secreto del reto no aparece, ni siquiera al revelar', () => {
    const q = challenge
    render(<QuestionBody question={q} revealed />)
    expect(screen.queryByText(/Pingüino/)).not.toBeInTheDocument()
  })

  it('US6-3: se puede puntuar con los botones habituales', async () => {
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
