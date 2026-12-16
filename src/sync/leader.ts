import { usePlayStore } from '../store/playStore'
import { HEARTBEAT_MS, newId, parseMessage, type Message } from './protocol'
import type { Transport } from './transport'

export interface Leader {
  id: string
  /** Empieza a publicar instantáneas y a aceptar órdenes. */
  activate: () => void
  /** Deja de publicar (emite `bye` si era líder) y cierra el transporte. */
  stop: () => void
}

interface Options {
  transport: Transport
  id?: string
}

/** Controlador de la pantalla de juego: publica el estado y aplica las órdenes del presentador. */
export function createLeader({ transport, id = newId() }: Options): Leader {
  let active = false
  let off: (() => void) | null = null
  let unsubscribeStore: (() => void) | null = null
  let heartbeat: ReturnType<typeof setInterval> | null = null
  let lastPublished = { rev: -1, timeLeft: null as number | null, timeTotal: null as number | null }

  const post = (m: Message) => transport.post(m)

  function publish() {
    const { game, state, revealed, timeLeft, timeTotal, rev } = usePlayStore.getState()
    lastPublished = { rev, timeLeft, timeTotal }
    post({ t: 'snapshot', leaderId: id, rev, game, state, revealed, timeLeft, timeTotal })
  }

  function onData(data: unknown) {
    const m = parseMessage(data)
    if (!m || !active) return
    if (m.t === 'hello') publish()
    else if (m.t === 'order') {
      const result = usePlayStore.getState().applyOrder(m.order, m.baseRev)
      if (!result.ok) post({ t: 'reject', orderId: m.orderId, message: result.message })
    }
  }

  return {
    id,
    activate() {
      if (active) return
      active = true
      off = transport.subscribe(onData)
      unsubscribeStore = usePlayStore.subscribe((s) => {
        if (
          s.rev !== lastPublished.rev ||
          s.timeLeft !== lastPublished.timeLeft ||
          s.timeTotal !== lastPublished.timeTotal
        )
          publish()
      })
      heartbeat = setInterval(publish, HEARTBEAT_MS)
      publish()
    },
    stop() {
      if (active) post({ t: 'bye', id })
      active = false
      off?.()
      unsubscribeStore?.()
      if (heartbeat) clearInterval(heartbeat)
      transport.close()
    },
  }
}
