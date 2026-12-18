import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildGame } from '../domain/__fixtures__/builders'
import { challengeGame } from '../features/challenge/testUtils'
import { resetPlay } from '../features/play/testUtils'
import { usePlayStore } from '../store/playStore'
import { HEARTBEAT_MS, STALE_MESSAGE, WHOIS_MS, parseMessage, type Message } from './protocol'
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

describe('liderazgo entre pantallas de juego (US3)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetPlay()
    usePlayStore.getState().start(buildGame())
  })
  afterEach(() => vi.useRealTimers())

  it('sin otra pantalla, pregunta con whois y pasa a líder tras 300 ms', () => {
    const bus = createMemoryBus()
    const other = bus.transport()
    const received: Message[] = []
    other.subscribe((d) => {
      const m = parseMessage(d)
      if (m) received.push(m)
    })
    const leader = createLeader({ transport: bus.transport(), id: 'A' })
    leader.start()
    expect(leader.getRole()).toBe('checking')
    expect(received).toContainEqual({ t: 'whois', id: 'A' })
    vi.advanceTimersByTime(WHOIS_MS)
    expect(leader.getRole()).toBe('leader')
    leader.stop()
  })

  it('si ya hay un líder, la nueva pantalla queda pasiva y no publica ni acepta órdenes', () => {
    const bus = createMemoryBus()
    const first = createLeader({ transport: bus.transport(), id: 'A' })
    first.start()
    vi.advanceTimersByTime(WHOIS_MS)
    const second = createLeader({ transport: bus.transport(), id: 'B' })
    second.start()
    expect(second.getRole()).toBe('passive')
    expect(first.getRole()).toBe('leader')
    vi.advanceTimersByTime(WHOIS_MS * 2)
    expect(second.getRole()).toBe('passive')
    first.stop()
    second.stop()
  })

  it('takeover convierte a la anterior en pasiva (con bye) y a la nueva en líder con la partida guardada', () => {
    const bus = createMemoryBus()
    const watcher = bus.transport()
    const received: Message[] = []
    watcher.subscribe((d) => {
      const m = parseMessage(d)
      if (m) received.push(m)
    })
    const first = createLeader({ transport: bus.transport(), id: 'A' })
    first.start()
    vi.advanceTimersByTime(WHOIS_MS)
    const second = createLeader({ transport: bus.transport(), id: 'B' })
    second.start()
    // La partida avanza en la primera y se guarda; la segunda la recarga al tomar el control
    usePlayStore.getState().dispatch(select)
    usePlayStore.setState({ game: null, state: null })
    second.takeover()
    expect(second.getRole()).toBe('leader')
    expect(first.getRole()).toBe('passive')
    expect(received).toContainEqual({ t: 'bye', id: 'A' })
    expect(usePlayStore.getState().state?.active).not.toBeNull()
    first.stop()
    second.stop()
  })

  it('avisa de los cambios de rol', () => {
    const bus = createMemoryBus()
    const leader = createLeader({ transport: bus.transport(), id: 'A' })
    const roles: string[] = []
    leader.onRole((r) => roles.push(r))
    leader.start()
    vi.advanceTimersByTime(WHOIS_MS)
    expect(roles).toEqual(['checking', 'leader'])
    leader.stop()
  })

  it('FR-016: con dos presentadores y la misma revisión solo se aplica la primera orden', () => {
    const bus = createMemoryBus()
    const leader = createLeader({ transport: bus.transport(), id: 'A' })
    leader.start()
    vi.advanceTimersByTime(WHOIS_MS)
    usePlayStore.getState().dispatch(select)
    const p1 = bus.transport()
    const p2 = bus.transport()
    const rev = usePlayStore.getState().rev
    const order = { kind: 'action', action: { type: 'markCorrect' } } as const
    p1.post({ t: 'order', id: 'P1', orderId: 'o1', baseRev: rev, order })
    p2.post({ t: 'order', id: 'P2', orderId: 'o2', baseRev: rev, order })
    expect(usePlayStore.getState().state?.scores).toEqual({ a: 100, b: 0 })
    leader.stop()
  })
})

describe('leader · reproducción (005)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetPlay()
    const game = buildGame()
    game.categories[0]!.questions[0] = {
      type: 'audio',
      points: 100,
      prompt: 'Audio',
      media: { kind: 'file', src: 'media/a.wav', start: 1, end: 9 },
      revealSteps: [3, 5],
    }
    usePlayStore.getState().start(game)
    usePlayStore.getState().dispatch(select)
  })
  afterEach(() => vi.useRealTimers())

  it('publica una instantánea cuando solo cambia playback, sin subir rev', () => {
    const { leader, snapshots } = setup()
    leader.activate()
    const before = snapshots().length
    const { rev } = usePlayStore.getState()
    usePlayStore.getState().reportPlayback({ status: 'playing' })
    expect(snapshots()).toHaveLength(before + 1)
    expect(snapshots().at(-1)).toMatchObject({ rev, playback: { status: 'playing', step: 0 } })
  })

  it('aplica una orden media y rechaza una obsoleta', () => {
    const { leader, other, received } = setup()
    leader.activate()
    const { rev } = usePlayStore.getState()
    other.post({
      t: 'order',
      id: 'P',
      orderId: 'o1',
      baseRev: rev,
      order: { kind: 'media', command: 'nextStep', fromStep: 0 },
    })
    expect(usePlayStore.getState().playback.step).toBe(1)
    other.post({
      t: 'order',
      id: 'P',
      orderId: 'o2',
      baseRev: rev - 1,
      order: { kind: 'media', command: 'play' },
    })
    expect(received.find((m) => m.t === 'reject')).toMatchObject({
      orderId: 'o2',
      message: STALE_MESSAGE,
    })
  })
})

describe('leader · reto (006)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetPlay()
    usePlayStore.getState().start(challengeGame())
  })
  afterEach(() => vi.useRealTimers())

  it('publica challenge: null si la casilla abierta no es un reto o no hay casilla', () => {
    const { leader, snapshots } = setup()
    leader.activate()
    expect(snapshots().at(-1)).toMatchObject({ challenge: null })
    usePlayStore.getState().dispatch({ type: 'selectCell', categoryId: 'c3', value: 100 })
    expect(snapshots().at(-1)).toMatchObject({ challenge: null })
  })

  it('publica una instantánea cuando solo cambia challenge, sin subir rev', () => {
    usePlayStore.getState().dispatch({ type: 'selectCell', categoryId: 'c1', value: 100 })
    const { leader, snapshots } = setup()
    leader.activate()
    expect(snapshots().at(-1)).toMatchObject({ challenge: { phase: 'preparation', actor: null } })
    const before = snapshots().length
    const { rev } = usePlayStore.getState()
    usePlayStore.getState().challengeCommand({ command: 'start' })
    expect(snapshots()).toHaveLength(before + 1)
    expect(snapshots().at(-1)).toMatchObject({ rev, challenge: { phase: 'running' } })
  })

  it('aplica una orden challenge y rechaza una obsoleta', () => {
    usePlayStore.getState().dispatch({ type: 'selectCell', categoryId: 'c1', value: 100 })
    const { leader, other, received } = setup()
    leader.activate()
    const { rev } = usePlayStore.getState()
    other.post({
      t: 'order',
      id: 'P',
      orderId: 'o1',
      baseRev: rev,
      order: { kind: 'challenge', command: 'start' },
    })
    expect(usePlayStore.getState().challenge.phase).toBe('running')
    other.post({
      t: 'order',
      id: 'P',
      orderId: 'o2',
      baseRev: rev - 1,
      order: { kind: 'challenge', command: 'finish' },
    })
    expect(received.find((m) => m.t === 'reject')).toMatchObject({
      orderId: 'o2',
      message: STALE_MESSAGE,
    })
    expect(usePlayStore.getState().challenge.phase).toBe('running')
  })

  it('rechaza con mensaje una orden challenge que no encaja', () => {
    usePlayStore.getState().dispatch({ type: 'selectCell', categoryId: 'c1', value: 100 })
    const { leader, other, received } = setup()
    leader.activate()
    other.post({
      t: 'order',
      id: 'P',
      orderId: 'o3',
      baseRev: usePlayStore.getState().rev,
      order: { kind: 'challenge', command: 'finish' },
    })
    expect(received.find((m) => m.t === 'reject')).toMatchObject({
      orderId: 'o3',
      message: 'El reto aún no ha empezado.',
    })
  })
})
