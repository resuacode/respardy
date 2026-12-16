import { act, render } from '@testing-library/react'
import { buildCategory, buildGame, buildQuestion } from '../../domain/__fixtures__/builders'
import { getQuestion, type Question } from '../../domain'
import { createFakeFactory } from '../../media/testUtils'
import { usePlayStore } from '../../store/playStore'
import { resetPlay } from '../play/testUtils'
import { EngineProvider } from './engineContext'
import { MediaStage } from './MediaStage'

export type MediaQuestion = Extract<Question, { type: 'audio' | 'video' | 'image' }>

/** Abre en el store la casilla c1/100 con esta pregunta y monta su reproductor con motores falsos. */
export function renderStage(question: Partial<MediaQuestion> & { type: MediaQuestion['type'] }) {
  resetPlay()
  const c1 = buildCategory('c1', [100, 200])
  c1.questions[0] = buildQuestion(100, question as never)
  usePlayStore.getState().start(buildGame({ categories: [c1, buildCategory('c2')] }))
  usePlayStore.getState().dispatch({ type: 'selectCell', categoryId: 'c1', value: 100 })
  const { game } = usePlayStore.getState()
  const q = getQuestion(game!, 'c1', 100) as MediaQuestion
  const fake = createFakeFactory()
  const view = render(
    <EngineProvider value={fake.factory}>
      <MediaStage question={q} />
    </EngineProvider>,
  )
  /** Envía una orden de reproducción como lo haría el presentador. */
  const command = (...args: Parameters<ReturnType<typeof usePlayStore.getState>['mediaCommand']>) =>
    act(() => void usePlayStore.getState().mediaCommand(...args))
  return { ...view, ...fake, command, question: q }
}

export const audioFile = {
  type: 'audio',
  media: { kind: 'file', src: 'media/a.wav', start: 1, end: 9 },
} as const
