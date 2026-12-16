import { describe, expect, it } from 'vitest'
import { buildGame, play } from '../__fixtures__/builders'
import { createInitialState } from './initialState'
import { getQuestion, getResponder, isCellUsed } from './selectors'

describe('selectores básicos', () => {
  const game = buildGame()

  it('getQuestion devuelve la pregunta de una casilla o undefined', () => {
    expect(getQuestion(game, 'c1', 200)?.points).toBe(200)
    expect(getQuestion(game, 'c1', 999)).toBeUndefined()
    expect(getQuestion(game, 'zz', 100)).toBeUndefined()
  })

  it('isCellUsed refleja las casillas cerradas', () => {
    const s = play(game, [
      { type: 'selectCell', categoryId: 'c1', value: 100 },
      { type: 'markCorrect' },
    ])
    expect(isCellUsed(s, 'c1', 100)).toBe(true)
    expect(isCellUsed(s, 'c1', 200)).toBe(false)
  })

  it('getResponder indica quién responde o null', () => {
    expect(getResponder(createInitialState(game))).toBeNull()
    const s = play(game, [{ type: 'selectCell', categoryId: 'c1', value: 100 }])
    expect(getResponder(s)).toStrictEqual({ teamId: 'a', member: null })
  })
})
