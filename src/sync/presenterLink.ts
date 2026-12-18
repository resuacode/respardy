import {
  DISCONNECT_MS,
  newId,
  parseMessage,
  type Message,
  type Order,
  type Snapshot,
} from './protocol'
import type { Transport } from './transport'

export type LinkStatus = 'connecting' | 'connected' | 'disconnected' | 'unsupported'

export interface LinkView {
  status: LinkStatus
  snapshot: Snapshot | null
  error: string | null
}

export interface PresenterLink {
  start: () => void
  stop: () => void
  send: (order: Order) => void
  getView: () => LinkView
  subscribe: (fn: () => void) => () => void
}

interface Options {
  /** Abre el transporte al arrancar (así el enlace puede pararse y arrancar de nuevo). */
  connect: () => Transport | null
  id?: string
}

/** Controlador de la ventana del presentador: recibe instantáneas y envía órdenes. */
export function createPresenterLink({ connect, id = newId() }: Options): PresenterLink {
  let transport: Transport | null = null
  let view: LinkView = {
    status: 'connecting',
    snapshot: null,
    error: null,
  }
  const listeners = new Set<() => void>()
  let off: (() => void) | null = null
  let watchdog: ReturnType<typeof setTimeout> | null = null
  const pending = new Set<string>()

  const set = (next: LinkView) => {
    view = next
    for (const fn of [...listeners]) fn()
  }

  function arm() {
    if (watchdog) clearTimeout(watchdog)
    watchdog = setTimeout(() => set({ ...view, status: 'disconnected' }), DISCONNECT_MS)
  }

  function onData(data: unknown) {
    const m = parseMessage(data)
    if (!m) return
    if (m.t === 'snapshot') {
      const { rev, game, state, revealed, timeLeft, timeTotal, playback, challenge } = m
      arm()
      set({
        status: 'connected',
        snapshot: { rev, game, state, revealed, timeLeft, timeTotal, playback, challenge },
        error: null,
      })
    } else if (m.t === 'bye') {
      if (watchdog) clearTimeout(watchdog)
      set({ ...view, status: 'disconnected' })
    } else if (m.t === 'reject' && pending.delete(m.orderId)) {
      set({ ...view, error: m.message })
    }
  }

  return {
    start() {
      transport = connect()
      if (!transport) {
        set({ status: 'unsupported', snapshot: null, error: null })
        return
      }
      set({ status: 'connecting', snapshot: null, error: null })
      off = transport.subscribe(onData)
      arm()
      transport.post({ t: 'hello', id } satisfies Message)
    },
    stop() {
      off?.()
      if (watchdog) clearTimeout(watchdog)
      transport?.close()
      transport = null
    },
    send(order) {
      if (!transport || view.status !== 'connected' || !view.snapshot) return
      const orderId = newId()
      pending.add(orderId)
      transport.post({
        t: 'order',
        id,
        orderId,
        baseRev: view.snapshot.rev,
        order,
      } satisfies Message)
    },
    getView: () => view,
    subscribe(fn) {
      listeners.add(fn)
      return () => void listeners.delete(fn)
    },
  }
}
