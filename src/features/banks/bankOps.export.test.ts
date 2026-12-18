import { describe, expect, it } from 'vitest'
import { validateBank } from '../../domain'
import { buildCategory, buildGame, buildQuestion } from '../../domain/__fixtures__/builders'
import { addFromBank, countQuestions, describeReport, exportBank } from './bankOps'

const game = () =>
  buildGame({
    rows: [100, 200],
    categories: [
      buildCategory('c1', [100, 200], { name: 'Geografía' }),
      buildCategory('c2', [100, 200], {
        name: 'Retos',
        mode: 'individual',
        questions: [
          buildQuestion(100, { type: 'challenge', kind: 'mime', secret: 'nadar' } as never),
          buildQuestion(200),
        ],
      }),
    ],
  })

describe('exportBank', () => {
  it('produce un banco válido solo con categorías y preguntas', () => {
    const r = exportBank(game(), [0, 1], { title: 'Mi banco', description: 'Desc' })
    if (!r.ok) throw new Error('ok')
    expect(r.value).toMatchObject({ schemaVersion: 1, title: 'Mi banco', description: 'Desc' })
    expect(r.value.id).toMatch(/^b-[0-9a-f]{8}$/)
    expect(r.value.categories.map((c) => c.name)).toEqual(['Geografía', 'Retos'])
    expect(r.value).not.toHaveProperty('teams')
    expect(r.value).not.toHaveProperty('rows')
    expect(r.value).not.toHaveProperty('settings')
    expect(validateBank(r.value).ok).toBe(true)
  })

  it('omite la descripción vacía', () => {
    const r = exportBank(game(), [0], { title: 'X', description: '  ' })
    expect(r.ok && 'description' in r.value).toBe(false)
  })

  it('da errores en español sin título, sin categorías o con preguntas inválidas', () => {
    const sinTitulo = exportBank(game(), [0], { title: ' ' })
    expect(!sinTitulo.ok && sinTitulo.error.some((e) => e.location.includes('Título'))).toBe(true)
    const sinCats = exportBank(game(), [], { title: 'X' })
    expect(!sinCats.ok && sinCats.error.length).toBeGreaterThan(0)
    const g = game()
    g.categories[0].questions[0] = buildQuestion(100, { prompt: '' })
    const roto = exportBank(g, [0], { title: 'X' })
    expect(!roto.ok && roto.error[0].location).toContain('Geografía')
  })

  it('ida y vuelta: exportar y añadir conserva preguntas y valores', () => {
    const g = game()
    const exported = exportBank(g, [1], { title: 'X' })
    if (!exported.ok) throw new Error('ok')
    const target = buildGame({ rows: [100, 200], categories: [buildCategory('z', [100, 200])] })
    const added = addFromBank(target, exported.value, [
      { categoryIndex: 0, questionIndexes: [0, 1] },
    ])
    if (!added.ok) throw new Error('ok')
    expect(added.game.categories[1].questions).toEqual(g.categories[1].questions)
    expect(added.game.categories[1].mode).toBe('individual')
  })
})

describe('countQuestions / describeReport', () => {
  it('cuenta preguntas de todas las categorías', () => {
    const b = { schemaVersion: 1 as const, id: 'b', title: 'B', categories: game().categories }
    expect(countQuestions(b)).toBe(4)
  })

  const base = { categories: 1, questions: 1, filled: 0, renamed: [], removedPlaceholders: 0 }
  it('singular y plural', () => {
    expect(describeReport(base)).toBe('Añadida 1 categoría y 1 pregunta')
    expect(describeReport({ ...base, categories: 2, questions: 5 })).toBe(
      'Añadidas 2 categorías y 5 preguntas',
    )
  })
  it('añade lo que queda por completar, renombres y retiradas', () => {
    const text = describeReport({
      categories: 1,
      questions: 2,
      filled: 1,
      renamed: [{ from: 'A', to: 'A (2)' }],
      removedPlaceholders: 1,
    })
    expect(text).toContain('1 por completar')
    expect(text).toContain('renombrada «A» a «A (2)»')
    expect(text).toContain('se ha retirado 1 categoría vacía')
    expect(describeReport({ ...base, filled: 3, removedPlaceholders: 2 })).toContain(
      '3 por completar; se han retirado 2 categorías vacías',
    )
  })
})
