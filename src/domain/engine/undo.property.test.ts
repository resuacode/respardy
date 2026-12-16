import { describe, expect, it } from 'vitest'
import { buildCategory, buildGame, buildTeam } from '../__fixtures__/builders'
import { deepFreeze } from '../__fixtures__/deepFreeze'
import type { Game } from '../schema/game'
import { applyAction } from './applyAction'
import { createInitialState } from './initialState'
import { getStealCandidates } from './selectors'
import { cellKey, type Action, type GameState } from './types'

/** PRNG determinista (mulberry32) para reproducir secuencias. */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function validActions(game: Game, s: GameState): Action[] {
  const adjust: Action = { type: 'adjustScore', teamId: game.teams[0].id, delta: 25 }
  if (s.finished) return [adjust]
  if (!s.active) {
    const free = game.categories.flatMap((c) =>
      game.rows
        .filter((v) => !s.usedCells.includes(cellKey(c.id, v)))
        .map((value): Action => ({ type: 'selectCell', categoryId: c.id, value })),
    )
    return [...free, { type: 'passTurn' }, adjust]
  }
  if (s.active.awaitingSteal) {
    return [
      ...getStealCandidates(game, s).map((teamId): Action => ({ type: 'steal', teamId })),
      { type: 'skip' },
    ]
  }
  return [{ type: 'markCorrect' }, { type: 'markWrong' }, { type: 'skip' }, adjust]
}

describe('deshacer (propiedad)', () => {
  const rows = [100, 200, 300, 400, 500]
  const game = deepFreeze(
    buildGame({
      rows,
      categories: ['a', 'b', 'c', 'd', 'e', 'f'].map((id) =>
        buildCategory(id, rows, id === 'f' ? { mode: 'individual' } : {}),
      ),
      teams: [
        buildTeam('x', { members: ['Ana', 'Bea'] }),
        buildTeam('y'),
        buildTeam('z', { members: ['Carla'] }),
      ],
      settings: { penalizeWrong: true, allowSteal: true, timerDefault: 30 },
    }),
  )

  for (const seed of [1, 7, 42, 2026, 99999]) {
    it(`SC-004: 100 acciones seguidas de 100 deshacer devuelven el estado inicial (semilla ${seed})`, () => {
      const rand = mulberry32(seed)
      const initial = deepFreeze(createInitialState(game))
      let s = initial
      for (let i = 0; i < 100; i++) {
        const options = validActions(game, s)
        const r = applyAction(game, s, options[Math.floor(rand() * options.length)])
        if (!r.ok) throw new Error(r.error.code)
        s = deepFreeze(r.value)
      }
      expect(s.history).toHaveLength(100)
      for (let i = 0; i < 100; i++) {
        const r = applyAction(game, s, { type: 'undo' })
        if (!r.ok) throw new Error(r.error.code)
        s = deepFreeze(r.value)
      }
      expect(s).toStrictEqual(initial)
    })
  }
})
