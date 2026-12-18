import { beforeEach, describe, expect, it } from 'vitest'
import { challengeGame } from '../features/challenge/testUtils'
import { resetPlay } from '../features/play/testUtils'
import { STALE_MESSAGE } from '../sync/protocol'
import { usePlayStore } from './playStore'

const store = () => usePlayStore.getState()
const open = (categoryId: string, value: number) =>
  store().dispatch({ type: 'selectCell', categoryId, value })
const NOT_JUDGING = 'El reto aún no ha terminado: espera al fin del tiempo o pulsa «Terminar ya».'

describe('playStore · reto (006)', () => {
  beforeEach(() => {
    resetPlay()
    store().start(challengeGame())
  })

  it('arranca en preparación y sin actor', () => {
    expect(store().challenge).toEqual({ phase: 'preparation', actor: null })
  })

  it('challengeCommand se rechaza si la pregunta abierta no es un reto', () => {
    expect(store().challengeCommand({ command: 'start' })).toEqual({
      ok: false,
      message: 'La pregunta abierta no es un reto.',
    })
    open('c3', 100)
    expect(store().challengeCommand({ command: 'start' }).ok).toBe(false)
  })

  it('aplica las transiciones sin subir rev', () => {
    open('c1', 100)
    const rev = store().rev
    expect(store().challengeCommand({ command: 'start' })).toEqual({ ok: true })
    expect(store().challenge.phase).toBe('running')
    expect(store().challengeCommand({ command: 'finish' })).toEqual({ ok: true })
    expect(store().challenge.phase).toBe('judging')
    expect(store().rev).toBe(rev)
  })

  it('rechaza finish en preparación y deja el estado como estaba', () => {
    open('c1', 100)
    const r = store().challengeCommand({ command: 'finish' })
    expect(r.ok).toBe(false)
    expect(store().challenge.phase).toBe('preparation')
  })

  it('elige actor entre los miembros del equipo que responde (colectiva) y solo en preparación', () => {
    open('c1', 100) // turno del equipo A
    expect(store().challengeCommand({ command: 'actor', actor: 'Luis' })).toEqual({ ok: true })
    expect(store().challenge.actor).toBe('Luis')
    expect(store().challengeCommand({ command: 'actor', actor: 'Pepe' }).ok).toBe(false)
    store().challengeCommand({ command: 'start' })
    expect(store().challengeCommand({ command: 'actor', actor: 'Ana' }).ok).toBe(false)
  })

  it('en una categoría individual no se elige actor', () => {
    open('c2', 100)
    expect(store().challengeCommand({ command: 'actor', actor: 'Ana' }).ok).toBe(false)
  })

  it('markCorrect y markWrong se rechazan fuera de juicio y funcionan en juicio', () => {
    open('c1', 100)
    expect(store().dispatch({ type: 'markCorrect' })).toBe(false)
    expect(store().error).toBe(NOT_JUDGING)
    expect(store().dispatch({ type: 'markWrong' })).toBe(false)
    store().challengeCommand({ command: 'start' })
    expect(store().dispatch({ type: 'markCorrect' })).toBe(false)
    store().challengeCommand({ command: 'finish' })
    expect(store().dispatch({ type: 'markCorrect' })).toBe(true)
    expect(store().state!.scores.a).toBe(100)
  })

  it('en preguntas que no son reto, markCorrect no tiene puerta', () => {
    open('c3', 100)
    expect(store().dispatch({ type: 'markCorrect' })).toBe(true)
  })

  it('skip y adjustScore no tienen puerta', () => {
    open('c1', 100)
    expect(store().dispatch({ type: 'adjustScore', teamId: 'a', delta: 10 })).toBe(true)
    expect(store().dispatch({ type: 'skip' })).toBe(true)
  })

  it('reveal se ignora fuera de juicio y funciona en juicio', () => {
    open('c1', 100)
    store().reveal()
    expect(store().revealed).toBe(false)
    store().challengeCommand({ command: 'start' })
    store().reveal()
    expect(store().revealed).toBe(false)
    store().challengeCommand({ command: 'finish' })
    store().reveal()
    expect(store().revealed).toBe(true)
  })

  it('el reto se reinicia al cambiar de casilla, init, start, resume y newGame', () => {
    open('c1', 100)
    store().challengeCommand({ command: 'start' })
    store().challengeCommand({ command: 'finish' })
    store().dispatch({ type: 'markCorrect' })
    open('c1', 200)
    expect(store().challenge).toEqual({ phase: 'preparation', actor: null })

    store().challengeCommand({ command: 'start' })
    store().start(challengeGame())
    expect(store().challenge.phase).toBe('preparation')

    open('c1', 100)
    store().challengeCommand({ command: 'start' })
    store().resume()
    expect(store().challenge.phase).toBe('preparation')

    open('c1', 100)
    store().challengeCommand({ command: 'start' })
    store().init(challengeGame())
    expect(store().challenge.phase).toBe('preparation')

    open('c1', 100)
    store().challengeCommand({ command: 'start' })
    store().newGame()
    expect(store().challenge.phase).toBe('preparation')
  })

  it('se conserva con adjustScore y con el fallo que abre el robo', () => {
    open('c1', 100)
    store().challengeCommand({ command: 'start' })
    store().challengeCommand({ command: 'finish' })
    store().dispatch({ type: 'adjustScore', teamId: 'a', delta: 5 })
    expect(store().challenge.phase).toBe('judging')
    store().dispatch({ type: 'markWrong' })
    expect(store().state!.active?.awaitingSteal).toBe(true)
    expect(store().challenge.phase).toBe('judging')
  })

  it('applyOrder admite challenge con baseRev y descarta la obsoleta', () => {
    open('c1', 100)
    const rev = store().rev
    expect(store().applyOrder({ kind: 'challenge', command: 'start' }, rev)).toEqual({ ok: true })
    expect(store().challenge.phase).toBe('running')
    expect(store().applyOrder({ kind: 'challenge', command: 'finish' }, rev - 1)).toEqual({
      ok: false,
      message: STALE_MESSAGE,
    })
    expect(store().challenge.phase).toBe('running')
  })

  it('dos órdenes start con el mismo baseRev dan el mismo resultado', () => {
    open('c1', 100)
    const rev = store().rev
    store().applyOrder({ kind: 'challenge', command: 'start' }, rev)
    expect(store().applyOrder({ kind: 'challenge', command: 'start' }, rev)).toEqual({ ok: true })
    expect(store().challenge.phase).toBe('running')
  })

  it('applyOrder reveal en un reto sin juzgar responde con el mensaje de la puerta', () => {
    open('c1', 100)
    expect(store().applyOrder({ kind: 'reveal' }, store().rev)).toEqual({
      ok: false,
      message: NOT_JUDGING,
    })
    store().challengeCommand({ command: 'start' })
    store().challengeCommand({ command: 'finish' })
    expect(store().applyOrder({ kind: 'reveal' }, store().rev)).toEqual({ ok: true })
  })
})
