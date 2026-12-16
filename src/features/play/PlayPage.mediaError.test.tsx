import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildCategory, buildGame, buildQuestion } from '../../domain/__fixtures__/builders'
import { createFakeFactory } from '../../media/testUtils'
import { usePlayStore } from '../../store/playStore'
import { createMemoryBus } from '../../sync/testUtils'
import { EngineProvider } from '../media/engineContext'
import { PlayPage } from './PlayPage'
import { resetPlay } from './testUtils'

function setup() {
  const fake = createFakeFactory()
  const game = buildGame({
    settings: { penalizeWrong: false, allowSteal: false, timerDefault: 30 },
    categories: [
      buildCategory('c1', [100, 200], {
        questions: [
          buildQuestion(100, {
            type: 'audio',
            media: { kind: 'file', src: 'media/no-existe.mp3' },
          } as never),
          buildQuestion(200),
        ],
      }),
      buildCategory('c2'),
    ],
  })
  const bus = createMemoryBus()
  render(
    <MemoryRouter>
      <EngineProvider value={fake.factory}>
        <PlayPage game={game} connect={() => bus.transport()} />
      </EngineProvider>
    </MemoryRouter>,
  )
  return fake
}

describe('PlayPage · fallos de carga (US4)', () => {
  beforeEach(() => resetPlay())

  it('con el medio roto se puede puntuar, revelar y saltar como siempre', async () => {
    const fake = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Categoría c1 100' }))
    act(() => fake.last().emitError('No se ha podido cargar el audio. Comprueba el archivo.'))
    expect(screen.getByRole('alert')).toHaveTextContent('No se ha podido cargar el audio')
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Revelar respuesta' }))
    expect(screen.getByText('Respuesta')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Acierto' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('listitem', { name: /Equipo A: 100 puntos/ })).toBeInTheDocument()
    expect(usePlayStore.getState().playback.status).toBe('idle')
  })

  it('«Saltar» también funciona con el medio roto', () => {
    const fake = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Categoría c1 100' }))
    act(() => fake.last().emitError('Fallo'))
    fireEvent.click(screen.getByRole('button', { name: 'Saltar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
