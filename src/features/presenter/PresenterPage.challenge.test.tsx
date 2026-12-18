import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { ChallengeView } from '../../challenge/challenge'
import { play } from '../../domain/__fixtures__/builders'
import { ANSWER, SECRET, challengeGame } from '../challenge/testUtils'
import { renderPresenter, select } from './testUtils'

const view = (phase: ChallengeView['phase'] = 'preparation', actor: string | null = null) => ({
  phase,
  actor,
})

describe('PresenterPage · secreto del reto (US2)', () => {
  it('el secreto y la respuesta están ocultos hasta pulsar «Ver secreto»', async () => {
    const user = userEvent.setup()
    renderPresenter({ game: challengeGame(), actions: [select], snapshot: { challenge: view() } })
    const region = screen.getByRole('region', { name: 'Pregunta abierta' })
    expect(region).not.toHaveTextContent(SECRET)
    expect(region).not.toHaveTextContent(ANSWER)
    expect(region).toHaveTextContent(/no se proyecta/i)
    await user.click(within(region).getByRole('button', { name: 'Ver secreto' }))
    expect(region).toHaveTextContent(`${SECRET}-mime`)
    expect(region).toHaveTextContent(`${ANSWER}-mime`)
  })

  it('«Ocultar secreto» lo vuelve a ocultar', async () => {
    const user = userEvent.setup()
    renderPresenter({ game: challengeGame(), actions: [select], snapshot: { challenge: view() } })
    await user.click(screen.getByRole('button', { name: 'Ver secreto' }))
    await user.click(screen.getByRole('button', { name: 'Ocultar secreto' }))
    expect(screen.getByRole('region', { name: 'Pregunta abierta' })).not.toHaveTextContent(SECRET)
  })

  it('al cambiar de pregunta vuelve a estar oculto', async () => {
    const user = userEvent.setup()
    const { publish } = renderPresenter({
      game: challengeGame(),
      actions: [select],
      snapshot: { challenge: view() },
    })
    await user.click(screen.getByRole('button', { name: 'Ver secreto' }))
    expect(screen.getByRole('region', { name: 'Pregunta abierta' })).toHaveTextContent(SECRET)
    // Otra casilla de reto: la sección se remonta y el secreto vuelve a estar oculto
    publish({
      state: play(challengeGame(), [{ type: 'selectCell', categoryId: 'c1', value: 200 }]),
      challenge: view(),
    })
    const region = screen.getByRole('region', { name: 'Pregunta abierta' })
    expect(region).not.toHaveTextContent(SECRET)
    expect(within(region).getByRole('button', { name: 'Ver secreto' })).toBeInTheDocument()
  })

  it('mostrar u ocultar el secreto no envía ninguna orden', async () => {
    const user = userEvent.setup()
    const { orders } = renderPresenter({
      game: challengeGame(),
      actions: [select],
      snapshot: { challenge: view() },
    })
    await user.click(screen.getByRole('button', { name: 'Ver secreto' }))
    await user.click(screen.getByRole('button', { name: 'Ocultar secreto' }))
    expect(orders()).toEqual([])
  })

  it('las preguntas que no son reto no tienen «Ver secreto»', () => {
    renderPresenter({
      game: challengeGame(),
      actions: [{ type: 'selectCell', categoryId: 'c3', value: 100 }],
    })
    expect(screen.queryByRole('button', { name: 'Ver secreto' })).not.toBeInTheDocument()
  })
})

describe('PresenterPage · controles del reto (US3, US6)', () => {
  const open = (challenge: ReturnType<typeof view>, timeLeft: number | null = 5) =>
    renderPresenter({
      game: challengeGame(),
      actions: [select],
      snapshot: { challenge, timeLeft, timeTotal: 5 },
    })

  it('US6: muestra la fase y el temporizador', () => {
    open(view('running'), 3)
    const region = screen.getByRole('region', { name: 'Pregunta abierta' })
    expect(within(region).getByText('En marcha')).toBeInTheDocument()
    expect(within(region).getByRole('timer')).toHaveTextContent('3 s')
  })

  it('US6: «Empezar» y «Terminar ya» envían órdenes challenge', async () => {
    const user = userEvent.setup()
    const { orders, publish } = open(view())
    await user.click(screen.getByRole('button', { name: 'Empezar' }))
    expect(orders().at(-1)).toEqual({ kind: 'challenge', command: 'start' })
    publish({ challenge: view('running') })
    await user.click(screen.getByRole('button', { name: 'Terminar ya' }))
    expect(orders().at(-1)).toEqual({ kind: 'challenge', command: 'finish' })
  })

  it('US6: Acierto, Fallo y Revelar están deshabilitados fuera del juicio y activos en él', () => {
    const names = ['Acierto', 'Fallo', 'Revelar respuesta']
    for (const phase of ['preparation', 'running'] as const) {
      const { unmount } = open(view(phase))
      for (const n of names) expect(screen.getByRole('button', { name: n })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Saltar' })).toBeEnabled()
      unmount()
    }
    open(view('judging'))
    for (const n of names) expect(screen.getByRole('button', { name: n })).toBeEnabled()
  })

  it('US6: sin pantalla de juego conectada no hay controles del reto', () => {
    renderPresenter({
      game: challengeGame(),
      actions: [select],
      snapshot: { challenge: view() },
      connected: false,
    })
    expect(screen.queryByRole('button', { name: 'Empezar' })).not.toBeInTheDocument()
    expect(screen.getByText(/No hay ninguna partida abierta/)).toBeInTheDocument()
  })

  it('US6: una orden rechazada muestra el mensaje en español', async () => {
    const user = userEvent.setup()
    const { reject } = open(view())
    await user.click(screen.getByRole('button', { name: 'Empezar' }))
    reject('El reto aún no ha empezado.')
    expect(screen.getByRole('alert')).toHaveTextContent('El reto aún no ha empezado.')
  })

  it('US3: en una colectiva con miembros elige quién actúa y se envía la orden', async () => {
    const user = userEvent.setup()
    const { orders, publish } = open(view())
    expect(screen.getByText('Actúa: Equipo A')).toBeInTheDocument()
    await user.selectOptions(screen.getByRole('combobox', { name: 'Quién actúa' }), 'Luis')
    expect(orders().at(-1)).toEqual({ kind: 'challenge', command: 'actor', actor: 'Luis' })
    publish({ challenge: view('preparation', 'Luis') })
    expect(screen.getByText('Actúa: Luis (Equipo A)')).toBeInTheDocument()
    publish({ challenge: view('running', 'Luis') })
    expect(screen.queryByRole('combobox', { name: 'Quién actúa' })).not.toBeInTheDocument()
  })

  it('US3: en una categoría individual anuncia al miembro del turno sin selector', () => {
    renderPresenter({
      game: challengeGame(),
      actions: [{ type: 'selectCell', categoryId: 'c2', value: 100 }],
      snapshot: { challenge: view() },
    })
    expect(screen.getByText('Actúa: Ana (Equipo A)')).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Quién actúa' })).not.toBeInTheDocument()
  })

  it('US3: un equipo sin miembros se anuncia solo por su nombre y sin selector', () => {
    renderPresenter({
      game: challengeGame(),
      actions: [{ type: 'passTurn' }, { type: 'selectCell', categoryId: 'c1', value: 100 }],
      snapshot: { challenge: view() },
    })
    expect(screen.getByText('Actúa: Equipo B')).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Quién actúa' })).not.toBeInTheDocument()
  })
})
