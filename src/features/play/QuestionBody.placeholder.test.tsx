import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { buildCategory, buildGame, buildQuestion, play } from '../../domain/__fixtures__/builders'
import type { Question } from '../../domain'
import { QuestionBody } from './QuestionBody'
import { QuestionModal } from './QuestionModal'

const media = { kind: 'file', src: 'media/a.mp3' }
const cases: [string, Question][] = [
  ['audio', buildQuestion(100, { type: 'audio', media } as never)],
  ['video', buildQuestion(100, { type: 'video', media } as never)],
  ['image', buildQuestion(100, { type: 'image', src: 'media/a.png' } as never)],
  [
    'challenge',
    buildQuestion(100, { type: 'challenge', kind: 'mime', secret: 'Pingüino' } as never),
  ],
]

describe('QuestionBody: tipos sin reproducción todavía', () => {
  it.each(cases)('US6-3: %s muestra el enunciado y un marcador de posición', (_t, q) => {
    render(<QuestionBody question={q} revealed={false} />)
    expect(screen.getByText('Pregunta de 100')).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent(/próximamente/i)
  })

  it('US6-4: el secreto del reto no aparece, ni siquiera al revelar', () => {
    const q = cases[3][1]
    render(<QuestionBody question={q} revealed />)
    expect(screen.queryByText(/Pingüino/)).not.toBeInTheDocument()
  })

  it('US6-3: se puede puntuar con los botones habituales', async () => {
    const game = buildGame({
      categories: [
        buildCategory('c1', [100, 200], { questions: [cases[1][1], buildQuestion(200)] }),
        buildCategory('c2'),
      ],
    })
    const state = play(game, [{ type: 'selectCell', categoryId: 'c1', value: 100 }])
    const actions: unknown[] = []
    render(<QuestionModal game={game} state={state} onAction={(a) => !!actions.push(a)} />)
    await userEvent.click(screen.getByRole('button', { name: 'Acierto' }))
    expect(actions).toEqual([{ type: 'markCorrect' }])
  })
})
