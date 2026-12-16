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
