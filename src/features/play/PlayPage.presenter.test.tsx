import { act, render, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildGame } from '../../domain/__fixtures__/builders'
import { usePlayStore } from '../../store/playStore'
import { createMemoryBus } from '../../sync/testUtils'
import { PresenterPage } from '../presenter/PresenterPage'
import { PlayPage } from './PlayPage'
import { resetPlay } from './testUtils'

/** Pantalla de juego y ventana del presentador conectadas por un canal en memoria. */
function renderBoth() {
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
  return { play: within(play.container), presenter: within(presenter.container) }
}

describe('PlayPage + ventana del presentador (US1)', () => {
  beforeEach(() => resetPlay())

  it('SC-005: la respuesta no está en la pantalla de juego hasta revelar, con el presentador conectado', async () => {
    const { play, presenter } = renderBoth()
    await userEvent.click(play.getByRole('button', { name: 'Categoría c1 100' }))
    // La pantalla de juego no contiene la solución; la del presentador sí
    expect(play.queryByText('Respuesta')).not.toBeInTheDocument()
    expect(play.queryByText('Solución')).not.toBeInTheDocument()
    expect(presenter.getByRole('heading', { name: 'Respuesta (privada)' })).toBeInTheDocument()
    expect(presenter.getByText('Respuesta')).toBeInTheDocument()
    expect(play.queryByText(/privada/)).not.toBeInTheDocument()
  })

  it('FR-006: revelar desde el presentador muestra la solución en la pantalla de juego', async () => {
    const { play, presenter } = renderBoth()
    await userEvent.click(play.getByRole('button', { name: 'Categoría c1 100' }))
    await userEvent.click(presenter.getByRole('button', { name: 'Revelar respuesta' }))
    expect(play.getByText('Solución')).toBeInTheDocument()
    expect(presenter.getByText('Respuesta mostrada al público')).toBeInTheDocument()
  })

  it('FR-006: revelar desde la pantalla de juego actualiza al presentador', async () => {
    const { play, presenter } = renderBoth()
    await userEvent.click(play.getByRole('button', { name: 'Categoría c1 100' }))
    await userEvent.click(play.getByRole('button', { name: 'Revelar respuesta' }))
    expect(presenter.getByText('Respuesta mostrada al público')).toBeInTheDocument()
  })

  it('FR-005/FR-008: Acierto desde el presentador actualiza marcador y turno en ambas', async () => {
    const { play, presenter } = renderBoth()
    await userEvent.click(play.getByRole('button', { name: 'Categoría c1 100' }))
    await userEvent.click(presenter.getByRole('button', { name: 'Acierto' }))
    expect(play.getByRole('listitem', { name: 'Equipo A: 100 puntos' })).toBeInTheDocument()
    expect(
      presenter.getByRole('listitem', { name: 'Equipo B: 0 puntos, turno' }),
    ).toBeInTheDocument()
    expect(usePlayStore.getState().state?.scores.a).toBe(100)
  })

  it('FR-016: una orden obsoleta (doble pulsación) se rechaza y no puntúa dos veces', async () => {
    const { play, presenter } = renderBoth()
    await userEvent.click(play.getByRole('button', { name: 'Categoría c1 100' }))
    const acierto = presenter.getByRole('button', { name: 'Acierto' })
    act(() => {
      acierto.click()
      acierto.click()
    })
    expect(usePlayStore.getState().state?.scores).toEqual({ a: 100, b: 0 })
  })
})
