import { act, render, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { usePlayStore } from '../../store/playStore'
import { createMemoryBus } from '../../sync/testUtils'
import { challengeGame, SECRET } from '../challenge/testUtils'
import { PresenterPage } from '../presenter/PresenterPage'
import { PlayPage } from './PlayPage'
import { resetPlay } from './testUtils'

/** Pantalla de juego y ventana del presentador conectadas por un canal en memoria. */
async function renderBoth() {
  const bus = createMemoryBus()
  const game = challengeGame()
  const mountPlay = () =>
    render(
      <MemoryRouter>
        <PlayPage game={game} connect={() => bus.transport()} />
      </MemoryRouter>,
    )
  const play = mountPlay()
  const presenter = render(
    <MemoryRouter>
      <PresenterPage connect={() => bus.transport()} />
    </MemoryRouter>,
  )
  await act(async () => {
    await new Promise((r) => setTimeout(r, 400))
  })
  return { play, presenter, mountPlay, p: within(presenter.container), g: within(play.container) }
}

describe('Reto: pantalla de juego + ventana del presentador (US6)', () => {
  beforeEach(() => resetPlay())

  it('«Empezar» desde el presentador pone ambas ventanas «En marcha»; «Terminar ya» lleva al juicio', async () => {
    const { p, g } = await renderBoth()
    await userEvent.click(g.getByRole('button', { name: 'Categoría c1 100' }))
    await waitFor(() => expect(p.getByText('Preparación')).toBeInTheDocument())
    await userEvent.click(p.getByRole('button', { name: 'Empezar' }))
    await waitFor(() => expect(g.getByRole('status')).toHaveTextContent('En marcha'))
    expect(p.getByText('En marcha')).toBeInTheDocument()
    await userEvent.click(p.getByRole('button', { name: 'Terminar ya' }))
    await waitFor(() => expect(g.getByRole('status')).toHaveTextContent('Juicio'))
    expect(p.getByText('Juicio')).toBeInTheDocument()
  })

  it('un reto completo desde el presentador: secreto solo tras revelar y puntos al acertar', async () => {
    const { p, g } = await renderBoth()
    await userEvent.click(g.getByRole('button', { name: 'Categoría c1 100' }))
    await waitFor(() => expect(p.getByText('Preparación')).toBeInTheDocument())
    await userEvent.click(p.getByRole('button', { name: 'Ver secreto' }))
    expect(p.getByText(`Secreto: ${SECRET}-mime`)).toBeInTheDocument()
    expect(g.queryByText(new RegExp(SECRET))).not.toBeInTheDocument()
    await userEvent.click(p.getByRole('button', { name: 'Empezar' }))
    await userEvent.click(await p.findByRole('button', { name: 'Terminar ya' }))
    await waitFor(() => expect(p.getByRole('button', { name: 'Revelar respuesta' })).toBeEnabled())
    await userEvent.click(p.getByRole('button', { name: 'Revelar respuesta' }))
    await waitFor(() => expect(g.getByText(`${SECRET}-mime`)).toBeInTheDocument())
    await userEvent.click(p.getByRole('button', { name: 'Acierto' }))
    await waitFor(() =>
      expect(g.getByRole('listitem', { name: 'Equipo A: 100 puntos' })).toBeInTheDocument(),
    )
  })

  it('una orden con baseRev obsoleto se rechaza y no cambia la fase', async () => {
    const { g } = await renderBoth()
    await userEvent.click(g.getByRole('button', { name: 'Categoría c1 100' }))
    const stale = usePlayStore.getState().rev - 1
    const r = usePlayStore.getState().applyOrder({ kind: 'challenge', command: 'start' }, stale)
    expect(r.ok).toBe(false)
    expect(usePlayStore.getState().challenge.phase).toBe('preparation')
  })

  it('las fases no escriben nada en localStorage', async () => {
    const { g } = await renderBoth()
    await userEvent.click(g.getByRole('button', { name: 'Categoría c1 100' }))
    const before = Object.fromEntries(Object.entries(localStorage))
    await userEvent.click(g.getByRole('button', { name: 'Empezar' }))
    await userEvent.click(g.getByRole('button', { name: 'Terminar ya' }))
    expect(Object.fromEntries(Object.entries(localStorage))).toEqual(before)
  })

  it('recargar la pantalla de juego devuelve el reto a «Preparación»', async () => {
    const { g, play, mountPlay } = await renderBoth()
    await userEvent.click(g.getByRole('button', { name: 'Categoría c1 100' }))
    await userEvent.click(g.getByRole('button', { name: 'Empezar' }))
    expect(g.getByRole('status')).toHaveTextContent('En marcha')
    play.unmount()
    const again = mountPlay()
    await act(async () => {
      await new Promise((r) => setTimeout(r, 400))
    })
    expect(within(again.container).getByRole('status')).toHaveTextContent('Preparación')
    expect(within(again.container).queryByText(new RegExp(SECRET))).not.toBeInTheDocument()
  })
})
