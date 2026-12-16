import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { buildCategory, buildGame, buildQuestion } from '../../domain/__fixtures__/builders'
import type { PlaybackView } from '../../media/playback'
import { renderPresenter, select } from './testUtils'

const view = (over: Partial<PlaybackView> = {}): PlaybackView => ({
  status: 'idle',
  step: 0,
  blocked: false,
  error: null,
  ...over,
})

function mediaGame(question: object) {
  return buildGame({
    categories: [
      buildCategory('c1', [100, 200], {
        questions: [buildQuestion(100, question as never), buildQuestion(200)],
      }),
      buildCategory('c2'),
    ],
  })
}
const audio = {
  type: 'audio',
  media: { kind: 'file', src: 'media/a.wav', start: 1, end: 9 },
  answer: 'Lisboa',
}
const steps = { ...audio, revealSteps: [3, 5, 7] }

const lastOrder = (orders: () => unknown[]) => orders().at(-1)

describe('PresenterPage · control de la reproducción (US2)', () => {
  it('muestra controles y estado de la pregunta de audio, sin reproducir nada', () => {
    renderPresenter({ game: mediaGame(audio), actions: [select], snapshot: { playback: view() } })
    const region = screen.getByRole('region', { name: 'Pregunta abierta' })
    expect(
      within(region)
        .getAllByRole('status')
        .map((e) => e.textContent),
    ).toContain('Detenido')
    expect(within(region).getByRole('button', { name: 'Reproducir' })).toBeEnabled()
    expect(within(region).getByRole('button', { name: 'Repetir fragmento' })).toBeEnabled()
    expect(document.querySelector('audio, video, iframe')).toBeNull()
    expect(screen.queryByText(/Pulsa Reproducir para empezar/)).not.toBeInTheDocument()
  })

  it('cada botón envía la orden media correcta', async () => {
    const user = userEvent.setup()
    const { orders, publish } = renderPresenter({
      game: mediaGame(audio),
      actions: [select],
      snapshot: { playback: view() },
    })
    await user.click(screen.getByRole('button', { name: 'Reproducir' }))
    expect(lastOrder(orders)).toEqual({ kind: 'media', command: 'play' })
    publish({ playback: view({ status: 'playing' }) })
    await user.click(screen.getByRole('button', { name: 'Pausar' }))
    expect(lastOrder(orders)).toEqual({ kind: 'media', command: 'pause' })
    await user.click(screen.getByRole('button', { name: 'Repetir fragmento' }))
    expect(lastOrder(orders)).toEqual({ kind: 'media', command: 'replay' })
  })

  it('refleja los cambios de estado de la instantánea', () => {
    const { publish } = renderPresenter({
      game: mediaGame(audio),
      actions: [select],
      snapshot: { playback: view() },
    })
    publish({ playback: view({ status: 'playing' }) })
    expect(screen.getAllByRole('status').some((e) => e.textContent === 'Reproduciendo')).toBe(true)
    publish({ playback: view({ status: 'ended' }) })
    expect(screen.getAllByRole('status').some((e) => e.textContent === 'Fragmento terminado')).toBe(
      true,
    )
  })

  it('con el navegador bloqueado muestra qué hacer', () => {
    renderPresenter({
      game: mediaGame(audio),
      actions: [select],
      snapshot: { playback: view({ status: 'paused', blocked: true }) },
    })
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Pulsa «Reproducir» una vez en la pantalla de juego',
    )
  })

  it('en una pregunta no multimedia no hay controles de reproducción', () => {
    renderPresenter({ actions: [select] })
    expect(screen.queryByRole('button', { name: 'Reproducir' })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('group', { name: 'Controles de reproducción' }),
    ).not.toBeInTheDocument()
  })

  it('desconectado no hay controles de reproducción, solo el aviso', () => {
    renderPresenter({ game: mediaGame(audio), actions: [select], connected: false })
    expect(screen.queryByRole('button', { name: 'Reproducir' })).not.toBeInTheDocument()
    expect(screen.getByText(/No hay ninguna partida abierta/)).toBeInTheDocument()
  })

  it('una pregunta de imagen no tiene controles de reproducción', () => {
    renderPresenter({
      game: mediaGame({ type: 'image', src: 'media/i.svg' }),
      actions: [select],
      snapshot: { playback: view() },
    })
    expect(screen.queryByRole('button', { name: 'Reproducir' })).not.toBeInTheDocument()
  })

  it('«Acierto» y «Revelar» siguen funcionando con un fallo de carga', async () => {
    const user = userEvent.setup()
    const { orders } = renderPresenter({
      game: mediaGame(audio),
      actions: [select],
      snapshot: { playback: view({ status: 'error', error: 'No se ha podido cargar el audio.' }) },
    })
    expect(screen.getByRole('alert')).toHaveTextContent('No se ha podido cargar el audio.')
    await user.click(screen.getByRole('button', { name: 'Acierto' }))
    expect(lastOrder(orders)).toEqual({ kind: 'action', action: { type: 'markCorrect' } })
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(lastOrder(orders)).toEqual({ kind: 'media', command: 'retry' })
  })
})

describe('PresenterPage · pistas (US3)', () => {
  it('«Siguiente pista» envía fromStep con la pista vista y se desactiva en la última', async () => {
    const user = userEvent.setup()
    const { orders, publish } = renderPresenter({
      game: mediaGame(steps),
      actions: [select],
      snapshot: { playback: view({ step: 1 }) },
    })
    expect(screen.getByText('Pista 2 de 3')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Siguiente pista' }))
    expect(lastOrder(orders)).toEqual({ kind: 'media', command: 'nextStep', fromStep: 1 })
    publish({ playback: view({ step: 2 }) })
    expect(screen.getByText('Pista 3 de 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Siguiente pista' })).toBeDisabled()
  })

  it('un rechazo (otra ventana avanzó antes) se comunica con el mensaje en español', () => {
    const { reject } = renderPresenter({
      game: mediaGame(steps),
      actions: [select],
      snapshot: { playback: view() },
    })
    act(() => void screen.getByRole('button', { name: 'Siguiente pista' }).click())
    reject('La pista ya ha cambiado; revisa el estado e inténtalo de nuevo.')
    expect(screen.getByRole('alert')).toHaveTextContent('La pista ya ha cambiado')
  })
})
