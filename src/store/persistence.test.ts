import { beforeEach, describe, expect, it } from 'vitest'
import { buildGame, play } from '../domain/__fixtures__/builders'
import sampleGame from '../features/editor/sampleGame.json'
import { validateGame } from '../domain'
import { createInitialState } from '../domain'
import { clearSaved, loadSaved, loadSavedGame, save, STORAGE_KEY } from './persistence'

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
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 99, game, state }))
    expect(loadSaved(game)).toBeNull()
  })

  it('descarta el estado de otra partida', () => {
    save(buildGame({ id: 'otra' }), state)
    expect(loadSaved(game)).toBeNull()
  })

  it('descarta un estado con forma inválida', () => {
    const bad = { ...state, scores: { a: 100 } }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, game, state: bad }))
    expect(loadSaved(game)).toBeNull()
    const noHistory = { ...state, history: 'x' }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, game, state: noHistory }))
    expect(loadSaved(game)).toBeNull()
    const badTurn = { ...state, turnTeamId: 'zzz' }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, game, state: badTurn }))
    expect(loadSaved(game)).toBeNull()
  })

  it('clearSaved borra lo guardado', () => {
    save(game, state)
    clearSaved()
    expect(loadSaved(game)).toBeNull()
  })

  it('guarda una instantánea de la partida y la recupera sin conocerla de antemano', () => {
    save(game, state)
    expect(loadSavedGame()).toEqual({ game, state })
  })

  it('descarta una instantánea de partida inválida', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, game: { id: 'x' }, state }))
    expect(loadSavedGame()).toBeNull()
  })

  describe('migración de la v1', () => {
    const sample = validateGame(sampleGame)
    const sampleState = sample.ok ? createInitialState(sample.value) : null

    it('adopta el estado v1 del ejemplo con el ejemplo como instantánea y borra la clave', () => {
      localStorage.setItem(
        'respardy:play:v1',
        JSON.stringify({ version: 1, gameId: 'ejemplo-cumple', state: sampleState }),
      )
      expect(loadSavedGame()?.game.id).toBe('ejemplo-cumple')
      expect(localStorage.getItem('respardy:play:v1')).toBeNull()
    })

    it('borra cualquier otro v1 sin adoptarlo', () => {
      localStorage.setItem(
        'respardy:play:v1',
        JSON.stringify({ version: 1, gameId: 'otra', state }),
      )
      expect(loadSavedGame()).toBeNull()
      expect(localStorage.getItem('respardy:play:v1')).toBeNull()
      localStorage.setItem('respardy:play:v1', '{roto')
      expect(loadSavedGame()).toBeNull()
      expect(localStorage.getItem('respardy:play:v1')).toBeNull()
    })
  })
})
