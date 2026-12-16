import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildGame } from '../domain/__fixtures__/builders'
import { resetPlay } from '../features/play/testUtils'
import { usePlayStore } from '../store/playStore'
import { HEARTBEAT_MS, STALE_MESSAGE, parseMessage, type Message } from './protocol'
import { createLeader } from './leader'
import { createMemoryBus } from './testUtils'

const select = { type: 'selectCell', categoryId: 'c1', value: 100 } as const

function setup() {
  const bus = createMemoryBus()
  const leader = createLeader({ transport: bus.transport(), id: 'L' })
  const other = bus.transport()
  const received: Message[] = []
  other.subscribe((d) => {
    const m = parseMessage(d)
    if (m) received.push(m)
  })
  const snapshots = () =>
    received.filter((m): m is Extract<Message, { t: 'snapshot' }> => m.t === 'snapshot')
  return { leader, other, received, snapshots }
}

describe('leader (pantalla de juego)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetPlay()
    usePlayStore.getState().start(buildGame())
  })
  afterEach(() => vi.useRealTimers())

  it('responde a hello con una instantánea de la partida', () => {
    const { leader, other, snapshots } = setup()
    leader.activate()
    const before = snapshots().length
    other.post({ t: 'hello', id: 'P' })
    expect(snapshots()).toHaveLength(before + 1)
    expect(snapshots().at(-1)).toMatchObject({
      leaderId: 'L',
      rev: usePlayStore.getState().rev,
      revealed: false,
    })
    expect(snapshots().at(-1)?.game).toMatchObject({ id: 'test' })
    leader.stop()
  })

  it('publica una instantánea con cada cambio y un heartbeat cada 2 s', () => {
    const { leader, snapshots } = setup()
    leader.activate()
    const before = snapshots().length
    usePlayStore.getState().dispatch(select)
    expect(snapshots().length).toBe(before + 1)
    usePlayStore.getState().setTimeLeft(20, 30)
    expect(snapshots().at(-1)).toMatchObject({ timeLeft: 20, timeTotal: 30 })
    const n = snapshots().length
    vi.advanceTimersByTime(HEARTBEAT_MS)
    expect(snapshots().length).toBe(n + 1)
    leader.stop()
  })

  it('sin partida publica game y state nulos', () => {
    usePlayStore.setState({ game: null, state: null })
    const { leader, other, snapshots } = setup()
    leader.activate()
    other.post({ t: 'hello', id: 'P' })
    expect(snapshots().at(-1)).toMatchObject({ game: null, state: null })
    leader.stop()
  })

  it('aplica una orden con la revisión correcta y publica el resultado', () => {
    const { leader, other, snapshots } = setup()
    leader.activate()
    other.post({
      t: 'order',
      id: 'P',
      orderId: 'o1',
      baseRev: usePlayStore.getState().rev,
      order: { kind: 'action', action: select },
    })
    expect(usePlayStore.getState().state?.active).toMatchObject({ categoryId: 'c1', value: 100 })
    expect(snapshots().at(-1)?.state?.active).not.toBeNull()
    leader.stop()
  })

  it('rechaza una revisión obsoleta sin aplicar nada', () => {
    const { leader, other, received } = setup()
    leader.activate()
    const rev = usePlayStore.getState().rev
    usePlayStore.getState().dispatch(select)
    other.post({
      t: 'order',
      id: 'P',
      orderId: 'o2',
      baseRev: rev,
      order: { kind: 'action', action: { type: 'markCorrect' } },
    })
    expect(usePlayStore.getState().state?.scores.a).toBe(0)
    expect(received).toContainEqual({ t: 'reject', orderId: 'o2', message: STALE_MESSAGE })
    leader.stop()
  })

  it('comunica el rechazo del dominio como reject', () => {
    const { leader, other, received } = setup()
    leader.activate()
    other.post({
      t: 'order',
      id: 'P',
      orderId: 'o3',
      baseRev: usePlayStore.getState().rev,
      order: { kind: 'action', action: { type: 'markCorrect' } },
    })
    const reject = received.find((m) => m.t === 'reject')
    expect(reject).toMatchObject({ orderId: 'o3' })
    leader.stop()
  })

  it('revelar por orden marca la respuesta como revelada', () => {
    usePlayStore.getState().dispatch(select)
    const { leader, other } = setup()
    leader.activate()
    other.post({
      t: 'order',
      id: 'P',
      orderId: 'o4',
      baseRev: usePlayStore.getState().rev,
      order: { kind: 'reveal' },
    })
    expect(usePlayStore.getState().revealed).toBe(true)
    leader.stop()
  })

  it('ignora mensajes inválidos y emite bye al parar', () => {
    const { leader, other, received } = setup()
    leader.activate()
    other.post({ t: 'order', orderId: 'x' })
    other.post('basura')
    leader.stop()
    expect(received.at(-1)).toEqual({ t: 'bye', id: 'L' })
    // parado: no responde más
    const n = received.length
    other.post({ t: 'hello', id: 'P' })
    expect(received.length).toBe(n)
  })
})
