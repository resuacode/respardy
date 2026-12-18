import { describe, expect, it } from 'vitest'
import { validateGame, type Bank, type Game } from '../../domain'
import { deepFreeze } from '../../domain/__fixtures__/deepFreeze'
import { buildCategory, buildGame, buildQuestion } from '../../domain/__fixtures__/builders'
import { addFromBank, type Selection } from './bankOps'

const bank = (categories: Bank['categories']): Bank => ({
  schemaVersion: 1,
  id: 'b',
  title: 'Banco',
  categories,
})
const cat = (id: string, points: number[], over = {}) =>
  buildCategory(id, points, { name: `Cat ${id}`, ...over })
const all = (b: Bank, i: number): Selection => ({
  categoryIndex: i,
  questionIndexes: b.categories[i].questions.map((_, q) => q),
})
/** Partida con una categoría ya editada (para que no sea marcador vacío). */
const game3 = (over: Partial<Game> = {}) =>
  buildGame({ rows: [100, 200, 300], categories: [cat('x', [100, 200, 300])], ...over })

describe('addFromBank — adaptación a filas', () => {
  it('ordena por valor y asigna la fila de cada posición', () => {
    const b = bank([cat('a', [50, 10, 30])])
    const r = addFromBank(game3(), b, [all(b, 0)])
    if (!r.ok) throw new Error('debería poder añadirse')
    const added = r.game.categories[1]
    expect(added.questions.map((q) => q.points)).toEqual([100, 200, 300])
    expect(added.questions.map((q) => q.prompt)).toEqual([
      'Pregunta de 10',
      'Pregunta de 30',
      'Pregunta de 50',
    ])
    expect(r.report).toMatchObject({ categories: 1, questions: 3, filled: 0 })
  })

  it('rellena con abiertas vacías las filas que faltan', () => {
    const b = bank([cat('a', [10, 20])])
    const r = addFromBank(game3(), b, [all(b, 0)])
    if (!r.ok) throw new Error('ok')
    const qs = r.game.categories[1].questions
    expect(qs).toHaveLength(3)
    expect(qs[2]).toEqual({ type: 'open', points: 300, prompt: '' })
    expect(r.report.filled).toBe(1)
    expect(r.report.questions).toBe(2)
  })

  it('rechaza todo si una categoría tiene más preguntas marcadas que filas', () => {
    const b = bank([cat('a', [1, 2, 3, 4]), cat('b', [1, 2])])
    const g = game3()
    const r = addFromBank(g, b, [all(b, 0), all(b, 1)])
    expect(r).toEqual({ ok: false, errors: [{ category: 'Cat a', selected: 4, max: 3 }] })
  })

  it('con preguntas sueltas solo copia las marcadas, ordenadas', () => {
    const b = bank([cat('a', [10, 20, 30, 40])])
    const r = addFromBank(game3(), b, [{ categoryIndex: 0, questionIndexes: [3, 1] }])
    if (!r.ok) throw new Error('ok')
    expect(r.game.categories[1].questions.slice(0, 2).map((q) => q.prompt)).toEqual([
      'Pregunta de 20',
      'Pregunta de 40',
    ])
  })

  it('ignora entradas sin preguntas y categorías vacías de selección', () => {
    const b = bank([cat('a', [10]), cat('b', [10])])
    const r = addFromBank(game3(), b, [{ categoryIndex: 0, questionIndexes: [] }, all(b, 1)])
    if (!r.ok) throw new Error('ok')
    expect(r.report.categories).toBe(1)
    expect(r.game.categories.map((c) => c.name)).toEqual(['Cat x', 'Cat b'])
  })

  it('conserva todos los campos y el modo de cada pregunta', () => {
    const b = bank([
      cat('a', [10, 20, 30], {
        mode: 'individual',
        questions: [
          buildQuestion(10, { type: 'choice', options: ['a', 'b'], correctIndex: 1 } as never),
          buildQuestion(20, {
            type: 'audio',
            media: { kind: 'file', src: 'media/x.wav', start: 1, end: 9 },
            revealSteps: [3, 6],
            timeLimit: 45,
          } as never),
          buildQuestion(30, { type: 'challenge', kind: 'drawing', secret: 'casa' } as never),
        ],
      }),
    ])
    const r = addFromBank(game3(), b, [all(b, 0)])
    if (!r.ok) throw new Error('ok')
    const added = r.game.categories[1]
    expect(added.mode).toBe('individual')
    expect(added.questions.map(({ points: _p, ...q }) => q)).toEqual(
      b.categories[0].questions.map(({ points: _p, ...q }) => q),
    )
  })
})

describe('addFromBank — identificadores y nombres', () => {
  it('da ids nuevos, distintos entre sí y de los del borrador', () => {
    const b = bank([cat('x', [10]), cat('y', [10])])
    const g = game3()
    const r = addFromBank(g, b, [all(b, 0), all(b, 1)])
    if (!r.ok) throw new Error('ok')
    const ids = r.game.categories.map((c) => c.id)
    expect(new Set(ids).size).toBe(3)
    expect(ids).not.toContain('y')
    expect(ids[0]).toBe('x')
  })

  it('renombra con «(2)», «(3)» sin distinguir mayúsculas y entre las de la misma operación', () => {
    const b = bank([
      cat('a', [10], { name: 'categoría x' }),
      cat('b', [10], { name: 'Categoría X' }),
    ])
    const g = game3({ categories: [cat('x', [100, 200, 300], { name: 'Categoría X' })] })
    const r = addFromBank(g, b, [all(b, 0), all(b, 1)])
    if (!r.ok) throw new Error('ok')
    expect(r.game.categories.map((c) => c.name)).toEqual([
      'Categoría X',
      'categoría x (2)',
      'Categoría X (3)',
    ])
    expect(r.report.renamed).toEqual([
      { from: 'categoría x', to: 'categoría x (2)' },
      { from: 'Categoría X', to: 'Categoría X (3)' },
    ])
  })

  it('al añadir dos veces el mismo banco quedan categorías independientes', () => {
    const b = bank([cat('a', [10])])
    const r1 = addFromBank(game3(), b, [all(b, 0)])
    if (!r1.ok) throw new Error('ok')
    const r2 = addFromBank(r1.game, b, [all(b, 0)])
    if (!r2.ok) throw new Error('ok')
    const [, c1, c2] = r2.game.categories
    expect(c1.id).not.toBe(c2.id)
    expect(c2.name).toBe('Cat a (2)')
    expect(c1.questions[0]).not.toBe(c2.questions[0])
  })
})

describe('addFromBank — categoría marcador y pureza', () => {
  const placeholder = buildCategory('p', [100, 200, 300], {
    name: 'Categoría 1',
    questions: [100, 200, 300].map((points) => ({ type: 'open' as const, points, prompt: '' })),
  })

  it('retira la categoría marcador vacía sin tocar y lo cuenta', () => {
    const b = bank([cat('a', [10, 20, 30])])
    const r = addFromBank(game3({ categories: [placeholder] }), b, [all(b, 0)])
    if (!r.ok) throw new Error('ok')
    expect(r.game.categories.map((c) => c.name)).toEqual(['Cat a'])
    expect(r.report.removedPlaceholders).toBe(1)
    expect(validateGame(r.game).ok).toBe(true)
  })

  it('no retira categorías editadas (enunciado, respuesta o tiempo)', () => {
    const b = bank([cat('a', [10])])
    for (const edit of [{ prompt: 'algo' }, { answer: 'r' }, { timeLimit: 20 }]) {
      const edited = {
        ...placeholder,
        questions: placeholder.questions.map((q, i) => (i === 0 ? { ...q, ...edit } : q)),
      }
      const r = addFromBank(game3({ categories: [edited] }), b, [all(b, 0)])
      if (!r.ok) throw new Error('ok')
      expect(r.game.categories).toHaveLength(2)
      expect(r.report.removedPlaceholders).toBe(0)
    }
  })

  it('no muta el borrador ni el banco y no comparte referencias', () => {
    const b = deepFreeze(bank([cat('a', [10, 20, 30])]))
    const g = deepFreeze(game3({ categories: [placeholder] }))
    const r = addFromBank(g, b, [all(b, 0)])
    if (!r.ok) throw new Error('ok')
    expect(r.game.categories[0].questions[0]).not.toBe(b.categories[0].questions[0])
  })

  it('el resultado solo falla la validación por los huecos de relleno', () => {
    const b = bank([cat('a', [10, 20])])
    const r = addFromBank(game3(), b, [all(b, 0)])
    if (!r.ok) throw new Error('ok')
    const v = validateGame(r.game)
    expect(!v.ok && v.error).toHaveLength(1)
    expect(!v.ok && v.error[0].location).toContain('pregunta de 300')
  })

  it('con las filas editadas respeta los valores de la partida', () => {
    const b = bank([cat('a', [1, 2])])
    const g = buildGame({ rows: [15, 40], categories: [cat('x', [15, 40])] })
    const r = addFromBank(g, b, [all(b, 0)])
    if (!r.ok) throw new Error('ok')
    expect(r.game.categories[1].questions.map((q) => q.points)).toEqual([15, 40])
  })
})
