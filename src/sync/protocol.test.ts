import { describe, expect, it } from 'vitest'
import { parseMessage, parseOrder } from './protocol'

describe('parseMessage', () => {
  it('acepta los mensajes de identificación', () => {
    for (const t of ['whois', 'leader', 'takeover', 'hello', 'bye'] as const) {
      expect(parseMessage({ t, id: 'x' })).toEqual({ t, id: 'x' })
    }
  })

  it('acepta una instantánea y una instantánea sin partida', () => {
    const base = {
      t: 'snapshot',
      leaderId: 'l',
      rev: 3,
      revealed: false,
      timeLeft: 20,
      timeTotal: 30,
    }
    expect(parseMessage({ ...base, game: { id: 'g' }, state: { scores: {} } })).not.toBeNull()
    expect(
      parseMessage({ ...base, game: null, state: null, timeLeft: null, timeTotal: null }),
    ).not.toBeNull()
  })

  it('acepta órdenes y rechazos', () => {
    expect(
      parseMessage({ t: 'order', id: 'p', orderId: 'o', baseRev: 1, order: { kind: 'reveal' } }),
    ).not.toBeNull()
    expect(parseMessage({ t: 'reject', orderId: 'o', message: 'no' })).not.toBeNull()
  })

  it('descarta basura, tipos desconocidos y mensajes incompletos', () => {
    expect(parseMessage(null)).toBeNull()
    expect(parseMessage('hola')).toBeNull()
    expect(parseMessage({ t: 'otro' })).toBeNull()
    expect(parseMessage({ t: 'whois' })).toBeNull()
    expect(parseMessage({ t: 'order', id: 'p', orderId: 'o', baseRev: 'x', order: {} })).toBeNull()
  })
})

describe('mensajes de reproducción (005)', () => {
  const snap = {
    t: 'snapshot',
    leaderId: 'l',
    rev: 3,
    revealed: false,
    timeLeft: null,
    timeTotal: null,
    game: null,
    state: null,
  }
  const playback = { status: 'playing', step: 1, blocked: false, error: null }

  it('acepta una instantánea con playback y sin él (se lee como null)', () => {
    expect(parseMessage({ ...snap, playback })).toMatchObject({ playback })
    expect(parseMessage({ ...snap, playback: null })).toMatchObject({ playback: null })
    expect(parseMessage(snap)).toMatchObject({ playback: null })
  })

  it('descarta un playback con un estado desconocido', () => {
    expect(parseMessage({ ...snap, playback: { ...playback, status: 'otro' } })).toBeNull()
  })

  it('acepta la orden media con cada comando y nextStep con fromStep', () => {
    for (const command of ['play', 'pause', 'replay', 'retry']) {
      expect(parseOrder({ kind: 'media', command })).toEqual({ kind: 'media', command })
    }
    expect(parseOrder({ kind: 'media', command: 'nextStep', fromStep: 0 })).toEqual({
      kind: 'media',
      command: 'nextStep',
      fromStep: 0,
    })
  })

  it('descarta comandos desconocidos y fromStep no entero', () => {
    expect(parseOrder({ kind: 'media', command: 'volumen' })).toBeNull()
    expect(parseOrder({ kind: 'media', command: 'nextStep', fromStep: 1.5 })).toBeNull()
    expect(parseOrder({ kind: 'media', command: 'nextStep', fromStep: 'a' })).toBeNull()
  })
})

describe('parseOrder', () => {
  it('acepta cada acción del dominio, reveal y newGame', () => {
    const actions = [
      { type: 'selectCell', categoryId: 'c1', value: 100 },
      { type: 'markCorrect' },
      { type: 'markWrong' },
      { type: 'steal', teamId: 'b' },
      { type: 'skip' },
      { type: 'passTurn' },
      { type: 'adjustScore', teamId: 'a', delta: -50 },
      { type: 'undo' },
    ]
    for (const action of actions) {
      expect(parseOrder({ kind: 'action', action })).toEqual({ kind: 'action', action })
    }
    expect(parseOrder({ kind: 'reveal' })).toEqual({ kind: 'reveal' })
    expect(parseOrder({ kind: 'newGame' })).toEqual({ kind: 'newGame' })
  })

  it('rechaza acciones inventadas o con campos inválidos', () => {
    expect(parseOrder({ kind: 'action', action: { type: 'hack' } })).toBeNull()
    expect(
      parseOrder({ kind: 'action', action: { type: 'adjustScore', teamId: 'a', delta: 1.5 } }),
    ).toBeNull()
    expect(
      parseOrder({ kind: 'action', action: { type: 'selectCell', categoryId: 'c' } }),
    ).toBeNull()
    expect(parseOrder({ kind: 'borrar' })).toBeNull()
  })
})

describe('mensajes de reto (006)', () => {
  const snap = {
    t: 'snapshot',
    leaderId: 'l',
    rev: 3,
    revealed: false,
    timeLeft: null,
    timeTotal: null,
    game: null,
    state: null,
  }

  it('acepta una instantánea con challenge y sin él (se lee como null)', () => {
    const challenge = { phase: 'running', actor: 'Ana' }
    expect(parseMessage({ ...snap, challenge })).toMatchObject({ challenge })
    expect(parseMessage({ ...snap, challenge: null })).toMatchObject({ challenge: null })
    expect(parseMessage(snap)).toMatchObject({ challenge: null })
  })

  it('descarta una fase desconocida', () => {
    expect(parseMessage({ ...snap, challenge: { phase: 'otra', actor: null } })).toBeNull()
  })

  it('acepta la orden challenge: start, finish y actor con nombre o null', () => {
    expect(parseOrder({ kind: 'challenge', command: 'start' })).toEqual({
      kind: 'challenge',
      command: 'start',
    })
    expect(parseOrder({ kind: 'challenge', command: 'finish' })).toEqual({
      kind: 'challenge',
      command: 'finish',
    })
    expect(parseOrder({ kind: 'challenge', command: 'actor', actor: 'Ana' })).toEqual({
      kind: 'challenge',
      command: 'actor',
      actor: 'Ana',
    })
    expect(parseOrder({ kind: 'challenge', command: 'actor', actor: null })).toEqual({
      kind: 'challenge',
      command: 'actor',
      actor: null,
    })
  })

  it('descarta comandos desconocidos y actor que no es texto ni null', () => {
    expect(parseOrder({ kind: 'challenge', command: 'pausa' })).toBeNull()
    expect(parseOrder({ kind: 'challenge', command: 'actor', actor: 3 })).toBeNull()
    expect(parseOrder({ kind: 'challenge', command: 'actor' })).toBeNull()
  })
})
