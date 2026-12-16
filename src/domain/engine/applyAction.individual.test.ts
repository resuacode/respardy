import { describe, expect, it } from 'vitest'
import { buildCategory, buildGame, buildTeam, play } from '../__fixtures__/builders'
import { getResponder } from './selectors'
import type { Action } from './types'

const rows = [100, 200, 300, 400]
const select = (categoryId: string, value: number): Action => ({
  type: 'selectCell',
  categoryId,
  value,
})
const correct: Action = { type: 'markCorrect' }
const wrong: Action = { type: 'markWrong' }
const skip: Action = { type: 'skip' }
const pass: Action = { type: 'passTurn' }

/** Partida con una categoría individual (ind) y otra por equipos (eq). Solo juega A (se pasa el turno de B). */
const game = (allowSteal = false) =>
  buildGame({
    rows,
    categories: [buildCategory('ind', rows, { mode: 'individual' }), buildCategory('eq', rows)],
    teams: [
      buildTeam('a', { members: ['Ana', 'Bea', 'Carlos'] }),
      buildTeam('b', { members: ['David', 'Elena'] }),
    ],
    settings: { penalizeWrong: false, allowSteal, timerDefault: 30 },
  })

describe('categorías individuales (US5)', () => {
  it('US5-1: en una casilla individual responde el miembro al que le toca', () => {
    const s = play(game(), [select('ind', 100)])
    expect(getResponder(s)).toStrictEqual({ teamId: 'a', member: 'Ana' })
  })

  it('US5-2: el miembro rota tras acierto, fallo o salto y vuelve al primero', () => {
    const g = game()
    const s1 = play(g, [select('ind', 100), correct, pass, select('ind', 200)])
    expect(getResponder(s1)?.member).toBe('Bea')
    const s2 = play(g, [wrong, pass, select('ind', 300)], s1)
    expect(getResponder(s2)?.member).toBe('Carlos')
    const s3 = play(g, [skip, pass, select('ind', 400)], s2)
    expect(getResponder(s3)?.member).toBe('Ana')
  })

  it('US5-3: las casillas por equipo no designan miembro ni hacen rotar', () => {
    const g = game()
    const s = play(g, [select('eq', 100)])
    expect(getResponder(s)).toStrictEqual({ teamId: 'a', member: null })
    const s2 = play(g, [correct, pass, select('ind', 100)], s)
    expect(getResponder(s2)?.member).toBe('Ana')
  })

  it('US5-4: un equipo sin miembros responde sin jugador designado', () => {
    const g = buildGame({
      categories: [buildCategory('ind', [100, 200], { mode: 'individual' })],
      teams: [buildTeam('a'), buildTeam('b', { members: [] })],
    })
    expect(getResponder(play(g, [select('ind', 100)]))?.member).toBeNull()
    expect(
      getResponder(play(g, [select('ind', 100), correct, select('ind', 200)]))?.member,
    ).toBeNull()
  })

  it('US5-5: en un robo responde el miembro que toca en el equipo que roba y su rotación avanza', () => {
    const g = game(true)
    const s = play(g, [select('ind', 100), wrong, { type: 'steal', teamId: 'b' }])
    expect(getResponder(s)).toStrictEqual({ teamId: 'b', member: 'David' })
    // A falló (Ana gastó su intento) y B acierta con David: ambos avanzan
    const s2 = play(g, [correct, select('ind', 200)], s)
    expect(getResponder(s2)).toStrictEqual({ teamId: 'b', member: 'Elena' })
    const s3 = play(g, [correct, select('ind', 300)], s2)
    expect(getResponder(s3)).toStrictEqual({ teamId: 'a', member: 'Bea' })
  })

  it('saltar durante un robo pendiente no hace rotar a nadie más', () => {
    const g = game(true)
    const s = play(g, [select('ind', 100), wrong, skip])
    expect(s.memberCursor).toStrictEqual({ a: 1, b: 0 })
  })
})
