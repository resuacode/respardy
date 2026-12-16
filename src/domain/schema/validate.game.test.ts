import { describe, expect, it } from 'vitest'
import { buildCategory, buildGame, buildQuestion, buildTeam } from '../__fixtures__/builders'
import example from '../__fixtures__/game.example.json'
import { validateGame } from './validate'
import type { ValidationError } from './validate'

function errorsOf(input: unknown): ValidationError[] {
  const r = validateGame(input)
  if (r.ok) throw new Error('Se esperaba una partida inválida')
  return r.error
}

const clone = <T>(v: T): T => structuredClone(v)

describe('validateGame · partidas válidas (US2-1)', () => {
  it('example: la partida de ejemplo del contrato es válida', () => {
    expect(validateGame(example).ok).toBe(true)
  })

  it('US2-1: una partida completa y correcta se acepta', () => {
    const r = validateGame(buildGame())
    expect(r.ok).toBe(true)
  })

  it('aplica los valores por defecto de settings y de mode', () => {
    const input: Record<string, unknown> = clone(buildGame())
    delete input.settings
    ;(input.categories as Record<string, unknown>[]).forEach((c) => delete c.mode)
    const r = validateGame(input)
    expect(r.ok && r.value.settings).toStrictEqual({
      penalizeWrong: false,
      allowSteal: false,
      timerDefault: 30,
    })
    expect(r.ok && r.value.categories[0].mode).toBe('team')
  })
})

describe('validateGame · estructura (US2-2, US2-6, casos límite)', () => {
  it('US2-2: falta la pregunta de un valor de fila', () => {
    const game = buildGame({
      categories: [buildCategory('c1'), buildCategory('c2', [100], { name: 'Música' })],
    })
    const errors = errorsOf(game)
    expect(errors).toHaveLength(1)
    expect(errors[0].location).toContain('Categoría 2 «Música»')
    expect(errors[0].message).toContain('200')
  })

  it('una categoría con una pregunta de un valor que no está en las filas', () => {
    const game = buildGame({ categories: [buildCategory('c1', [100, 200, 300])] })
    const errors = errorsOf(game)
    expect(errors[0].message).toContain('300')
  })

  it('dos preguntas con el mismo valor en una categoría', () => {
    const cat = buildCategory('c1', [100, 200])
    const game = buildGame({
      categories: [{ ...cat, questions: [...cat.questions, buildQuestion(100)] }],
    })
    expect(errorsOf(game).some((e) => e.message.includes('100'))).toBe(true)
  })

  it('US2-6: sin equipos, sin categorías o sin filas', () => {
    expect(errorsOf({ ...buildGame(), teams: [] })[0].location).toContain('Equipos')
    expect(errorsOf({ ...buildGame(), categories: [] })[0].location).toContain('Categorías')
    expect(errorsOf({ ...buildGame(), rows: [] }).length).toBeGreaterThan(0)
  })

  it('filas repetidas o no positivas', () => {
    expect(errorsOf(buildGame({ rows: [100, 100] })).some((e) => e.message.includes('repet'))).toBe(
      true,
    )
    expect(errorsOf({ ...buildGame(), rows: [0, 100] }).length).toBeGreaterThan(0)
    expect(errorsOf({ ...buildGame(), rows: [-100, 100] }).length).toBeGreaterThan(0)
  })

  it('nombres o ids de equipo vacíos o duplicados', () => {
    expect(
      errorsOf(buildGame({ teams: [buildTeam('a'), buildTeam('b', { name: 'Equipo A' })] }))[0]
        .location,
    ).toContain('Equipo 2')
    expect(
      errorsOf(buildGame({ teams: [buildTeam('a'), buildTeam('a', { name: 'Otro' })] })).length,
    ).toBe(1)
    expect(errorsOf(buildGame({ teams: [buildTeam('a', { name: '   ' })] })).length).toBe(1)
  })

  it('nombres de categoría duplicados (sin distinguir mayúsculas) o ids duplicados', () => {
    const dupName = buildGame({
      categories: [
        buildCategory('c1', [100, 200], { name: 'Cine' }),
        buildCategory('c2', [100, 200], { name: ' cine ' }),
      ],
    })
    expect(errorsOf(dupName)[0].location).toContain('Categoría 2')
    const dupId = buildGame({
      categories: [buildCategory('c1'), buildCategory('c1', [100, 200], { name: 'Otra' })],
    })
    expect(errorsOf(dupId).length).toBe(1)
  })

  it('timerDefault y timeLimit deben ser enteros positivos', () => {
    expect(
      errorsOf(
        buildGame({ settings: { penalizeWrong: false, allowSteal: false, timerDefault: 0 } }),
      ).length,
    ).toBe(1)
    const cat = buildCategory('c1', [100, 200])
    cat.questions[0] = buildQuestion(100, { timeLimit: 2.5 })
    expect(errorsOf(buildGame({ categories: [cat] }))[0].location).toContain('pregunta de 100')
  })
})

describe('validateGame · versión y errores múltiples (US2-5, US2-7)', () => {
  it('US2-5: versión ausente o desconocida da un único error que menciona la versión', () => {
    const noVersion: Record<string, unknown> = clone(buildGame())
    delete noVersion.schemaVersion
    for (const input of [
      noVersion,
      { ...buildGame(), schemaVersion: 2 },
      { ...buildGame(), schemaVersion: '1' },
    ]) {
      const errors = errorsOf(input)
      expect(errors).toHaveLength(1)
      expect(errors[0].message).toMatch(/versión/i)
    }
  })

  it('rechaza entradas que no son objetos', () => {
    expect(errorsOf(null)).toHaveLength(1)
    expect(errorsOf('hola')).toHaveLength(1)
  })

  it('US2-7: informa de todos los errores, no solo del primero', () => {
    const game = buildGame({
      title: '',
      teams: [buildTeam('a', { color: 'rojo' })],
      categories: [buildCategory('c1', [100, 200], { name: '' })],
    })
    expect(errorsOf(game).length).toBeGreaterThanOrEqual(3)
  })
})
