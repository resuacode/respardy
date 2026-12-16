import { beforeEach, describe, expect, it } from 'vitest'
import { buildGame, play } from '../domain/__fixtures__/builders'
import { clearSaved, loadSaved, save, STORAGE_KEY } from './persistence'

const game = buildGame()
const state = play(game, [
  { type: 'selectCell', categoryId: 'c1', value: 100 },
  { type: 'markCorrect' },
])

describe('persistencia del estado en curso', () => {
  beforeEach(() => localStorage.clear())

  it('guarda y recupera el estado', () => {
    save(game, state)
    expect(loadSaved(game)).toEqual(state)
  })

  it('devuelve null si no hay nada guardado', () => {
    expect(loadSaved(game)).toBeNull()
  })

  it('descarta JSON roto', () => {
    localStorage.setItem(STORAGE_KEY, '{no es json')
    expect(loadSaved(game)).toBeNull()
  })

  it('descarta otra versión', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 99, gameId: game.id, state }))
    expect(loadSaved(game)).toBeNull()
  })

  it('descarta el estado de otra partida', () => {
    save(buildGame({ id: 'otra' }), state)
    expect(loadSaved(game)).toBeNull()
  })

  it('descarta un estado con forma inválida', () => {
    const bad = { ...state, scores: { a: 100 } }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, gameId: game.id, state: bad }))
    expect(loadSaved(game)).toBeNull()
    const noHistory = { ...state, history: 'x' }
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, gameId: game.id, state: noHistory }),
    )
    expect(loadSaved(game)).toBeNull()
    const badTurn = { ...state, turnTeamId: 'zzz' }
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, gameId: game.id, state: badTurn }),
    )
    expect(loadSaved(game)).toBeNull()
  })

  it('clearSaved borra lo guardado', () => {
    save(game, state)
    clearSaved()
    expect(loadSaved(game)).toBeNull()
  })
})
