import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildCategory, buildGame, buildQuestion } from '../../domain/__fixtures__/builders'
import { createFakeFactory } from '../../media/testUtils'
import { createMemoryBus } from '../../sync/testUtils'
import { EngineProvider } from '../media/engineContext'
import { PlayPage } from './PlayPage'
import { resetPlay } from './testUtils'

const SECRET = 'Zanzíbar'

const cases = [
  [
    'audio',
    {
      type: 'audio',
      media: { kind: 'file', src: `media/${SECRET}.mp3`, start: 1, end: 9 },
      revealSteps: [3, 5],
    },
  ],
  ['vídeo de archivo', { type: 'video', media: { kind: 'file', src: `media/${SECRET}.mp4` } }],
  [
    'vídeo de YouTube',
    { type: 'video', media: { kind: 'youtube', videoId: 'dQw4w9WgXcQ', start: 1, end: 9 } },
  ],
  ['imagen', { type: 'image', src: `media/${SECRET}.png` }],
] as const

function renderGame(question: object, withPresenter: boolean) {
  const game = buildGame({
    categories: [
      buildCategory('c1', [100, 200], {
        questions: [
          buildQuestion(100, { ...question, answer: SECRET } as never),
          buildQuestion(200),
        ],
      }),
      buildCategory('c2'),
    ],
  })
  const bus = createMemoryBus()
  if (withPresenter) bus.transport().post({ t: 'hello', id: 'P' })
  return render(
    <MemoryRouter>
      <EngineProvider value={createFakeFactory().factory}>
        <PlayPage game={game} connect={() => bus.transport()} />
      </EngineProvider>
    </MemoryRouter>,
  )
}

/** Textos y atributos que un lector de pantalla o el público podrían ver. */
function exposed(): string[] {
  const out: string[] = [document.body.textContent ?? '']
  for (const el of document.body.querySelectorAll('*'))
    for (const name of ['aria-label', 'alt', 'title', 'aria-description', 'placeholder'])
      out.push(el.getAttribute(name) ?? '')
  return out
}

describe('PlayPage · la solución no se filtra por el contenido multimedia (US5)', () => {
  beforeEach(() => resetPlay())

  it.each(cases.flatMap(([n, q]) => [[n, true, q] as const, [n, false, q] as const]))(
    '%s: sin revelar no aparece en texto ni nombres accesibles (presentador conectado: %s)',
    async (_n, withPresenter, question) => {
      renderGame(question, withPresenter)
      await act(
        async () => void fireEvent.click(screen.getByRole('button', { name: 'Categoría c1 100' })),
      )
      expect(screen.getByRole('dialog')).toBeInTheDocument()
      expect(exposed().some((t) => t.includes(SECRET))).toBe(false)
      // los controles siguen operativos y siguen sin filtrar
      const play = screen.queryByRole('button', { name: 'Reproducir' })
      if (play) await act(async () => void fireEvent.click(play))
      expect(exposed().some((t) => t.includes(SECRET))).toBe(false)

      fireEvent.click(screen.getByRole('button', { name: 'Revelar respuesta' }))
      expect(screen.getByText(SECRET)).toBeInTheDocument()
    },
  )
})
