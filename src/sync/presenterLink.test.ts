import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildGame } from '../domain/__fixtures__/builders'
import { DISCONNECT_MS, parseMessage, type Message } from './protocol'
import { createPresenterLink } from './presenterLink'
import { createMemoryBus } from './testUtils'

const game = buildGame()
const snap = (rev: number, extra: object = {}) => ({
  t: 'snapshot',
  leaderId: 'L',
  rev,
  game,
  state: { scores: { a: 0, b: 0 }, active: null, finished: false, history: [] },
  revealed: false,
  timeLeft: null,
  timeTotal: null,
  ...extra,
})

function setup() {
  const bus = createMemoryBus()
  const link = createPresenterLink({ connect: () => bus.transport(), id: 'P' })
  const peer = bus.transport()
  const received: Message[] = []
  peer.subscribe((d) => {
    const m = parseMessage(d)
    if (m) received.push(m)
  })
  return { link, peer, received }
}

describe('presenterLink', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('envía hello al arrancar y está conectando hasta recibir una instantánea', () => {
    const { link, peer, received } = setup()
    expect(link.getView().status).toBe('connecting')
    link.start()
    expect(received).toContainEqual({ t: 'hello', id: 'P' })
    peer.post(snap(3))
    expect(link.getView()).toMatchObject({ status: 'connected', snapshot: { rev: 3 } })
    link.stop()
  })

  it('avisa a los suscriptores de cada cambio', () => {
    const { link, peer } = setup()
    const fn = vi.fn()
    link.subscribe(fn)
    link.start()
    peer.post(snap(1))
    expect(fn).toHaveBeenCalled()
    link.stop()
  })

  it('pasa a desconectado a los 5 s sin mensajes y se recupera con una instantánea', () => {
    const { link, peer } = setup()
    link.start()
    peer.post(snap(1))
    vi.advanceTimersByTime(DISCONNECT_MS + 100)
    expect(link.getView().status).toBe('disconnected')
    peer.post(snap(2))
    expect(link.getView()).toMatchObject({ status: 'connected', snapshot: { rev: 2 } })
    link.stop()
  })

  it('el heartbeat mantiene la conexión', () => {
    const { link, peer } = setup()
    link.start()
    peer.post(snap(1))
    vi.advanceTimersByTime(3000)
    peer.post(snap(1))
    vi.advanceTimersByTime(3000)
    expect(link.getView().status).toBe('connected')
    link.stop()
  })

  it('bye desconecta de inmediato', () => {
    const { link, peer } = setup()
    link.start()
    peer.post(snap(1))
    peer.post({ t: 'bye', id: 'L' })
    expect(link.getView().status).toBe('disconnected')
    link.stop()
  })

  it('send incluye la revisión de la última instantánea', () => {
    const { link, peer, received } = setup()
    link.start()
    peer.post(snap(7))
    link.send({ kind: 'reveal' })
    const order = received.find((m) => m.t === 'order')
    expect(order).toMatchObject({ id: 'P', baseRev: 7, order: { kind: 'reveal' } })
    link.stop()
  })

  it('send sin conexión no envía nada', () => {
    const { link, received } = setup()
    link.start()
    link.send({ kind: 'reveal' })
    expect(received.some((m) => m.t === 'order')).toBe(false)
    link.stop()
  })

  it('un reject de su orden deja el mensaje en error y una instantánea nueva lo limpia', () => {
    const { link, peer, received } = setup()
    link.start()
    peer.post(snap(1))
    link.send({ kind: 'reveal' })
    const orderId = (received.find((m) => m.t === 'order') as { orderId: string }).orderId
    peer.post({ t: 'reject', orderId: 'ajena', message: 'otra' })
    expect(link.getView().error).toBeNull()
    peer.post({ t: 'reject', orderId, message: 'No se pudo' })
    expect(link.getView().error).toBe('No se pudo')
    peer.post(snap(2))
    expect(link.getView().error).toBeNull()
    link.stop()
  })

  it('se puede parar y arrancar de nuevo', () => {
    const { link, peer } = setup()
    link.start()
    link.stop()
    link.start()
    peer.post(snap(4))
    expect(link.getView().status).toBe('connected')
    link.stop()
  })

  it('sin transporte queda en unsupported', () => {
    const link = createPresenterLink({ connect: () => null })
    link.start()
    expect(link.getView().status).toBe('unsupported')
    link.send({ kind: 'reveal' })
    link.stop()
  })
})

describe('presenterLink · playback (005)', () => {
  it('conserva playback de la instantánea en la vista', () => {
    const bus = createMemoryBus()
    const leader = bus.transport()
    const link = createPresenterLink({ connect: () => bus.transport(), id: 'P' })
    link.start()
    const playback = { status: 'paused', step: 2, blocked: true, error: null }
    leader.post({
      t: 'snapshot',
      leaderId: 'L',
      rev: 1,
      game: null,
      state: null,
      revealed: false,
      timeLeft: null,
      timeTotal: null,
      playback,
    })
    expect(link.getView().snapshot?.playback).toEqual(playback)
    link.stop()
  })
})

describe('presenterLink · reto (006)', () => {
  it('conserva challenge de la instantánea y envía órdenes challenge con baseRev', () => {
    const bus = createMemoryBus()
    const leader = bus.transport()
    const received: unknown[] = []
    leader.subscribe((d) => received.push(d))
    const link = createPresenterLink({ connect: () => bus.transport(), id: 'P' })
    link.start()
    const challenge = { phase: 'running', actor: 'Ana' }
    leader.post({
      t: 'snapshot',
      leaderId: 'L',
      rev: 7,
      game: null,
      state: null,
      revealed: false,
      timeLeft: null,
      timeTotal: null,
      playback: null,
      challenge,
    })
    expect(link.getView().snapshot?.challenge).toEqual(challenge)
    link.send({ kind: 'challenge', command: 'actor', actor: 'Luis' })
    expect(received.at(-1)).toMatchObject({
      t: 'order',
      baseRev: 7,
      order: { kind: 'challenge', command: 'actor', actor: 'Luis' },
    })
    link.stop()
  })
})
