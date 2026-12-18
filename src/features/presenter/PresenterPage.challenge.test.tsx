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
