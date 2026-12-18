import { getQuestion } from '../domain'
import { usePlayStore } from '../store/playStore'
import { HEARTBEAT_MS, WHOIS_MS, newId, parseMessage, type Message } from './protocol'
import type { Transport } from './transport'

export type LeaderRole = 'idle' | 'checking' | 'leader' | 'passive'

export interface Leader {
  id: string
  getRole: () => LeaderRole
  onRole: (fn: (role: LeaderRole) => void) => () => void
  /** Averigua si ya hay otra pantalla de juego y se hace líder o pasiva. */
  start: () => void
  /** Pasa a líder directamente (sin preguntar). */
  activate: () => void
  /** Toma el control: recarga la partida guardada y deja a la anterior pasiva. */
  takeover: () => void
  /** Emite `bye` si era líder, deja de escuchar y cierra el transporte. */
  stop: () => void
}

interface Options {
  transport: Transport
  id?: string
}

/** Controlador de la pantalla de juego: publica el estado y aplica las órdenes del presentador. */
/** La casilla abierta es un reto (solo entonces se publica su fase). */
function isChallengeOpen(): boolean {
  const { game, state } = usePlayStore.getState()
  const a = state?.active
  return !!game && !!a && getQuestion(game, a.categoryId, a.value)?.type === 'challenge'
}

export function createLeader({ transport, id = newId() }: Options): Leader {
  let role: LeaderRole = 'idle'
  const roleListeners = new Set<(role: LeaderRole) => void>()
  let off: (() => void) | null = null
  let unsubscribeStore: (() => void) | null = null
  let heartbeat: ReturnType<typeof setInterval> | null = null
  let whoisTimer: ReturnType<typeof setTimeout> | null = null
  let lastPublished = {
    rev: -1,
    timeLeft: null as number | null,
    timeTotal: null as number | null,
    playback: null as unknown,
    challenge: null as unknown,
  }

  const post = (m: Message) => transport.post(m)

  function setRole(next: LeaderRole) {
    if (role === next) return
    role = next
    for (const fn of [...roleListeners]) fn(role)
  }

  function publish() {
    const { game, state, revealed, timeLeft, timeTotal, rev, playback, challenge } =
      usePlayStore.getState()
    lastPublished = { rev, timeLeft, timeTotal, playback, challenge }
    const isChallenge = isChallengeOpen()
    post({
      t: 'snapshot',
      leaderId: id,
      rev,
      game,
      state,
      revealed,
      timeLeft,
      timeTotal,
      playback: state?.active ? playback : null,
      challenge: isChallenge ? challenge : null,
    })
  }

  function stopPublishing() {
    unsubscribeStore?.()
    unsubscribeStore = null
    if (heartbeat) clearInterval(heartbeat)
    heartbeat = null
  }

  function becomeLeader() {
    if (whoisTimer) clearTimeout(whoisTimer)
    whoisTimer = null
    if (role === 'leader') return
    setRole('leader')
    unsubscribeStore = usePlayStore.subscribe((s) => {
      if (
        s.rev !== lastPublished.rev ||
        s.timeLeft !== lastPublished.timeLeft ||
        s.timeTotal !== lastPublished.timeTotal ||
        s.playback !== lastPublished.playback ||
        s.challenge !== lastPublished.challenge
      )
        publish()
    })
    heartbeat = setInterval(publish, HEARTBEAT_MS)
    publish()
  }

  function becomePassive() {
    if (whoisTimer) clearTimeout(whoisTimer)
    whoisTimer = null
    if (role === 'leader') post({ t: 'bye', id })
    stopPublishing()
    setRole('passive')
  }

  function onData(data: unknown) {
    const m = parseMessage(data)
    if (!m) return
    if (role === 'leader') {
      if (m.t === 'whois') post({ t: 'leader', id })
      else if (m.t === 'hello') publish()
      else if (m.t === 'takeover') becomePassive()
      else if (m.t === 'order') {
        const result = usePlayStore.getState().applyOrder(m.order, m.baseRev)
        if (!result.ok) post({ t: 'reject', orderId: m.orderId, message: result.message })
      }
    } else if (role === 'checking' && m.t === 'leader') {
      becomePassive()
    }
  }

  function listen() {
    off ??= transport.subscribe(onData)
  }

  return {
    id,
    getRole: () => role,
    onRole(fn) {
      roleListeners.add(fn)
      return () => void roleListeners.delete(fn)
    },
    start() {
      listen()
      setRole('checking')
      // El temporizador se arma antes: la respuesta puede llegar de inmediato
      whoisTimer = setTimeout(becomeLeader, WHOIS_MS)
      post({ t: 'whois', id })
    },
    activate() {
      listen()
      becomeLeader()
    },
    takeover() {
      listen()
      usePlayStore.getState().resume()
      post({ t: 'takeover', id })
      becomeLeader()
    },
    stop() {
      if (role === 'leader') post({ t: 'bye', id })
      if (whoisTimer) clearTimeout(whoisTimer)
      stopPublishing()
      off?.()
      off = null
      role = 'idle'
      transport.close()
    },
  }
}
