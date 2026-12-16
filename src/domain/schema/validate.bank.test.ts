import { describe, expect, it } from 'vitest'
import { buildCategory, buildQuestion } from '../__fixtures__/builders'
import { validateBank } from './validate'

const bank = (overrides: Record<string, unknown> = {}) => ({
  schemaVersion: 1,
  id: 'cultura',
  title: 'Cultura general',
  description: 'Preguntas variadas',
  categories: [buildCategory('geo', [100, 200, 300, 400]), buildCategory('hist', [200, 500])],
  ...overrides,
})

describe('validateBank (US2-8)', () => {
  it('acepta un banco válido sin equipos y con puntuaciones libres', () => {
    expect(validateBank(bank()).ok).toBe(true)
  })

  it('aplica las mismas reglas de pregunta', () => {
    const cat = buildCategory('geo', [100], { name: 'Geografía' })
    cat.questions[0] = buildQuestion(100, {
      type: 'choice',
      options: ['a'],
      correctIndex: 0,
    } as never)
    const r = validateBank(bank({ categories: [cat] }))
    expect(!r.ok && r.error[0].location).toBe(
      'Categoría 1 «Geografía» › pregunta de 100 › opciones',
    )
  })

  it('rechaza puntuaciones repetidas dentro de una categoría', () => {
    const cat = buildCategory('geo', [100, 100])
    const r = validateBank(bank({ categories: [cat] }))
    expect(!r.ok && r.error[0].message).toContain('100')
  })

  it('exige versión, título y al menos una categoría', () => {
    expect(validateBank(bank({ schemaVersion: 3 })).ok).toBe(false)
    expect(validateBank(bank({ title: '' })).ok).toBe(false)
    expect(validateBank(bank({ categories: [] })).ok).toBe(false)
  })
})
