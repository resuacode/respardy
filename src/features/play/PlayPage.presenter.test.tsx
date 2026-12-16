import { act, render, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildGame } from '../../domain/__fixtures__/builders'
import { usePlayStore } from '../../store/playStore'
import { createMemoryBus } from '../../sync/testUtils'
import { PresenterPage } from '../presenter/PresenterPage'
import { PlayPage } from './PlayPage'
import { resetPlay } from './testUtils'

/** Pantalla de juego y ventana del presentador conectadas por un canal en memoria. */
async function renderBoth(fake = false) {
  const bus = createMemoryBus()
  const game = buildGame()
  const play = render(
    <MemoryRouter>
      <PlayPage game={game} connect={() => bus.transport()} />
    </MemoryRouter>,
  )
  const presenter = render(
    <MemoryRouter>
      <PresenterPage connect={() => bus.transport()} />
    </MemoryRouter>,
  )
  // La pantalla de juego tarda una ronda de «whois» en ser líder
  await act(async () => {
    if (fake) await vi.advanceTimersByTimeAsync(400)
    else await new Promise((r) => setTimeout(r, 400))
  })
  return { play: within(play.container), presenter: within(presenter.container) }
}

describe('PlayPage + ventana del presentador (US1)', () => {
  beforeEach(() => resetPlay())

  it('SC-005: la respuesta no está en la pantalla de juego hasta revelar, con el presentador conectado', async () => {
    const { play, presenter } = await renderBoth()
    await userEvent.click(play.getByRole('button', { name: 'Categoría c1 100' }))
    // La pantalla de juego no contiene la solución; la del presentador sí
    expect(play.queryByText('Respuesta')).not.toBeInTheDocument()
    expect(play.queryByText('Solución')).not.toBeInTheDocument()
    expect(presenter.getByRole('heading', { name: 'Respuesta (privada)' })).toBeInTheDocument()
    expect(presenter.getByText('Respuesta')).toBeInTheDocument()
    expect(play.queryByText(/privada/)).not.toBeInTheDocument()
  })

  it('FR-006: revelar desde el presentador muestra la solución en la pantalla de juego', async () => {
    const { play, presenter } = await renderBoth()
    await userEvent.click(play.getByRole('button', { name: 'Categoría c1 100' }))
    await userEvent.click(presenter.getByRole('button', { name: 'Revelar respuesta' }))
    expect(play.getByText('Solución')).toBeInTheDocument()
    expect(presenter.getByText('Respuesta mostrada al público')).toBeInTheDocument()
  })

  it('FR-006: revelar desde la pantalla de juego actualiza al presentador', async () => {
    const { play, presenter } = await renderBoth()
    await userEvent.click(play.getByRole('button', { name: 'Categoría c1 100' }))
    await userEvent.click(play.getByRole('button', { name: 'Revelar respuesta' }))
    expect(presenter.getByText('Respuesta mostrada al público')).toBeInTheDocument()
  })

  it('FR-005/FR-008: Acierto desde el presentador actualiza marcador y turno en ambas', async () => {
    const { play, presenter } = await renderBoth()
    await userEvent.click(play.getByRole('button', { name: 'Categoría c1 100' }))
    await userEvent.click(presenter.getByRole('button', { name: 'Acierto' }))
    expect(play.getByRole('listitem', { name: 'Equipo A: 100 puntos' })).toBeInTheDocument()
    expect(
      presenter.getByRole('listitem', { name: 'Equipo B: 0 puntos, turno' }),
    ).toBeInTheDocument()
    expect(usePlayStore.getState().state?.scores.a).toBe(100)
  })

  it('FR-016: una orden obsoleta (doble pulsación) se rechaza y no puntúa dos veces', async () => {
    const { play, presenter } = await renderBoth()
    await userEvent.click(play.getByRole('button', { name: 'Categoría c1 100' }))
    const acierto = presenter.getByRole('button', { name: 'Acierto' })
    act(() => {
      acierto.click()
      acierto.click()
    })
    expect(usePlayStore.getState().state?.scores).toEqual({ a: 100, b: 0 })
  })
})

describe('PlayPage + ventana del presentador (US2)', () => {
  beforeEach(() => resetPlay())
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('FR-011: «Abrir ventana del presentador» abre #/presentador en una ventana con nombre fijo', async () => {
    const open = vi.fn()
    vi.stubGlobal('open', open)
    const { play } = await renderBoth()
    await userEvent.click(play.getByRole('button', { name: 'Abrir ventana del presentador' }))
    expect(open).toHaveBeenCalledTimes(1)
    const [url, name] = open.mock.calls[0] as [string, string]
    expect(url).toMatch(/#\/presentador$/)
    expect(name).toBe('respardy-presentador')
  })

  it('FR-010: el presentador ve el mismo tiempo que la pantalla de juego', async () => {
    vi.useFakeTimers()
    const { presenter } = await renderBoth(true)
    act(
      () =>
        void usePlayStore.getState().dispatch({ type: 'selectCell', categoryId: 'c1', value: 100 }),
    )
    expect(presenter.getByRole('timer')).toHaveTextContent('30 s')
    act(() => void vi.advanceTimersByTime(3000))
    expect(presenter.getByRole('timer')).toHaveTextContent('27 s')
  })

  it('US2-1: elegir casilla desde el presentador abre la pregunta en la pantalla de juego', async () => {
    const { play, presenter } = await renderBoth()
    await userEvent.click(presenter.getByRole('button', { name: 'Categoría c2 200' }))
    expect(
      play.getByRole('dialog', { name: 'Pregunta de Categoría c2 por 200' }),
    ).toBeInTheDocument()
  })
})

describe('Varias pantallas de juego (US3)', () => {
  beforeEach(() => resetPlay())

  it('FR-015: la segunda queda en modo aviso y «Tomar el control» intercambia los papeles', async () => {
    const bus = createMemoryBus()
    const game = buildGame()
    // Al tomar el control se recarga la partida guardada, así que debe existir
    usePlayStore.getState().start(game)
    const first = render(
      <MemoryRouter>
        <PlayPage game={game} connect={() => bus.transport()} />
      </MemoryRouter>,
    )
    // La primera necesita su ronda de whois para ser líder
    await new Promise((r) => setTimeout(r, 400))
    const second = render(
      <MemoryRouter>
        <PlayPage game={game} connect={() => bus.transport()} />
      </MemoryRouter>,
    )
    const a = within(first.container)
    const b = within(second.container)
    expect(b.getByRole('alert')).toHaveTextContent('La partida ya está abierta en otra ventana')
    expect(b.queryByRole('button', { name: 'Categoría c1 100' })).not.toBeInTheDocument()
    expect(a.getByRole('button', { name: 'Categoría c1 100' })).toBeInTheDocument()

    await userEvent.click(b.getByRole('button', { name: 'Tomar el control' }))
    await waitFor(() => expect(a.getByRole('alert')).toBeInTheDocument())
    expect(b.getByRole('button', { name: 'Categoría c1 100' })).toBeInTheDocument()
    expect(a.queryByRole('button', { name: 'Categoría c1 100' })).not.toBeInTheDocument()
  })
})
