import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { buildCategory, buildGame, buildQuestion, play } from '../../domain/__fixtures__/builders'
import type { Question } from '../../domain'
import { createFakeFactory } from '../../media/testUtils'
import { usePlayStore } from '../../store/playStore'
import { EngineProvider } from '../media/engineContext'
import { ModalHarness } from './ModalHarness'
import { QuestionBody } from './QuestionBody'
import { resetPlay } from './testUtils'

const file = { kind: 'file', src: 'media/a.mp3' }
const cases: [string, Question][] = [
  ['audio', buildQuestion(100, { type: 'audio', media: file } as never)],
  ['video', buildQuestion(100, { type: 'video', media: file } as never)],
  ['image', buildQuestion(100, { type: 'image', src: 'media/a.png' } as never)],
]

describe('QuestionBody · multimedia (005)', () => {
  it.each(cases)('%s ya no muestra el marcador «próximamente»', (_t, q) => {
    render(<QuestionBody question={q} revealed={false} />)
    expect(screen.getByText('Pregunta de 100')).toBeInTheDocument()
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
    expect(screen.queryByText(/próximamente/i)).not.toBeInTheDocument()
  })

  it.each(cases)('%s pinta lo que reciba en la ranura media', (_t, q) => {
    render(<QuestionBody question={q} revealed={false} media={<p>Reproductor de prueba</p>} />)
    expect(screen.getByText('Reproductor de prueba')).toBeInTheDocument()
  })

  it('el modal de una pregunta de audio muestra el reproductor con «Reproducir»', () => {
    resetPlay()
    const game = buildGame({
      categories: [
        buildCategory('c1', [100, 200], { questions: [cases[0][1], buildQuestion(200)] }),
        buildCategory('c2'),
      ],
    })
    usePlayStore.getState().start(game)
    const state = play(game, [{ type: 'selectCell', categoryId: 'c1', value: 100 }])
    usePlayStore.setState({ state })
    render(
      <EngineProvider value={createFakeFactory().factory}>
        <ModalHarness game={game} state={state} onAction={() => true} />
      </EngineProvider>,
    )
    expect(screen.getByRole('group', { name: 'Reproductor de audio' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeInTheDocument()
  })
})
