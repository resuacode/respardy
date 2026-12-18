import { act, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { buildGame, play } from '../../domain/__fixtures__/builders'
import type { Action, Game, GameState } from '../../domain'
import { parseMessage, type Message, type Snapshot } from '../../sync/protocol'
import { createMemoryBus } from '../../sync/testUtils'
import { PresenterPage } from './PresenterPage'

export const select: Action = { type: 'selectCell', categoryId: 'c1', value: 100 }

/** Presentador conectado a un «líder» falso que responde a hello y guarda las órdenes recibidas. */
export function renderPresenter(
  opts: { game?: Game; actions?: Action[]; snapshot?: Partial<Snapshot>; connected?: boolean } = {},
) {
  const game = opts.game ?? buildGame()
  const bus = createMemoryBus()
  const leader = bus.transport()
  let rev = 1
  const current = (): Snapshot => ({
    rev,
    game,
    state: play(game, opts.actions ?? []),
    revealed: false,
    timeLeft: null,
    timeTotal: null,
    playback: null,
    challenge: null,
    ...opts.snapshot,
  })
  const publish = (over: Partial<Snapshot> = {}) => {
    if (over.rev === undefined) rev += 1
    act(() => leader.post({ t: 'snapshot', leaderId: 'L', ...current(), ...over }))
  }
  const messages: Message[] = []
  leader.subscribe((d) => {
    const m = parseMessage(d)
    if (!m) return
    messages.push(m)
    if (m.t === 'hello' && opts.connected !== false)
      leader.post({ t: 'snapshot', leaderId: 'L', ...current() })
  })
  const view = render(
    <MemoryRouter>
      <PresenterPage connect={() => bus.transport()} />
    </MemoryRouter>,
  )
  const orders = () =>
    messages
      .filter((m): m is Extract<Message, { t: 'order' }> => m.t === 'order')
      .map((m) => m.order)
  const reject = (message: string) => {
    const o = messages.filter((m) => m.t === 'order').at(-1) as { orderId: string }
    act(() => leader.post({ t: 'reject', orderId: o.orderId, message }))
  }
  return { ...view, game, leader, publish, orders, messages, reject }
}

export type { GameState }
