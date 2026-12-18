import { describe, expect, it } from 'vitest'
import { buildCategory } from '../../domain/__fixtures__/builders'
import { includedBanks, loadIncludedBanks } from './catalog'

const ok = (id: string) => ({
  schemaVersion: 1,
  id,
  title: id,
  categories: [buildCategory('c', [100])],
})

describe('loadIncludedBanks', () => {
  it('devuelve los bancos válidos y describe los inválidos', () => {
    const r = loadIncludedBanks({
      '/banks/a.json': ok('a'),
      '/banks/roto.json': { schemaVersion: 1, id: 'r' },
    })
    expect(r.banks.map((b) => b.id)).toEqual(['a'])
    expect(r.problems).toHaveLength(1)
    expect(r.problems[0]).toContain('roto.json')
  })

  it('descarta ids repetidos', () => {
    const r = loadIncludedBanks({ '/banks/a.json': ok('a'), '/banks/b.json': ok('a') })
    expect(r.banks).toHaveLength(1)
    expect(r.problems[0]).toContain('b.json')
  })
})

describe('bancos incluidos en el repositorio', () => {
  it('hay al menos dos y cubren los seis tipos de pregunta y los tres retos', () => {
    expect(includedBanks.length).toBeGreaterThanOrEqual(2)
    const questions = includedBanks.flatMap((b) => b.categories.flatMap((c) => c.questions))
    const types = new Set(questions.map((q) => q.type))
    expect([...types].sort()).toEqual(['audio', 'challenge', 'choice', 'image', 'open', 'video'])
    const kinds = new Set(questions.flatMap((q) => (q.type === 'challenge' ? [q.kind] : [])))
    expect([...kinds].sort()).toEqual(['drawing', 'imitation', 'mime'])
  })

  it('cada banco tiene al menos dos categorías', () => {
    for (const b of includedBanks) expect(b.categories.length).toBeGreaterThanOrEqual(2)
  })
})
