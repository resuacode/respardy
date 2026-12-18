import { describe, expect, it } from 'vitest'
import { checkBank, totalSizeWarning } from './bankCheck'

const valid = {
  schemaVersion: 1,
  id: 'demo',
  title: 'Demo',
  categories: [
    {
      id: 'c',
      name: 'C',
      questions: [
        { type: 'audio', points: 100, prompt: 'p', media: { kind: 'file', src: 'media/a.wav' } },
        { type: 'image', points: 200, prompt: 'p', src: 'media/i.svg' },
      ],
    },
  ],
}
const ctx = (over = {}) => ({ exists: () => true, seenIds: new Set<string>(), ...over })
const run = (file: string, data: unknown, c = ctx()) => checkBank(file, JSON.stringify(data), c)

describe('checkBank', () => {
  it('acepta un banco válido', () => {
    const r = run('demo.json', valid)
    expect(r.ok).toBe(true)
    expect(r.lines).toEqual(['✔ demo.json'])
  })

  it('no es JSON', () => {
    const r = checkBank('x.json', '{no', ctx())
    expect(r.ok).toBe(false)
    expect(r.lines[0]).toContain('x.json')
    expect(r.lines[0]).toContain('no es un JSON válido')
  })

  it('error de esquema con archivo y ubicación en español', () => {
    const roto = structuredClone(valid) as never as { categories: { questions: unknown[] }[] }
    roto.categories[0].questions[1] = {
      type: 'choice',
      points: 200,
      prompt: 'p',
      options: ['a'],
      correctIndex: 0,
    }
    const r = run('demo.json', roto)
    expect(r.ok).toBe(false)
    expect(r.lines.join('\n')).toMatch(/✘ demo\.json: .*opciones/)
  })

  it('el nombre del archivo debe ser el id', () => {
    const r = run('otro.json', valid)
    expect(r.ok).toBe(false)
    expect(r.lines.join('\n')).toContain('«demo.json»')
  })

  it('id repetido entre archivos', () => {
    const c = ctx()
    run('demo.json', valid, c)
    const r = run('demo.json', valid, c)
    expect(r.ok).toBe(false)
    expect(r.lines.join('\n')).toContain('repetido')
  })

  it('medio de archivo que no existe', () => {
    const r = run('demo.json', valid, ctx({ exists: (s: string) => s !== 'media/i.svg' }))
    expect(r.ok).toBe(false)
    expect(r.lines.join('\n')).toContain('media/i.svg')
  })

  it('medios de prueba y YouTube no se permiten en bancos incluidos', () => {
    const prueba = structuredClone(valid)
    ;(prueba.categories[0].questions[1] as { src: string }).src = 'media/prueba-imagen.svg'
    expect(run('demo.json', prueba).lines.join('\n')).toContain('prueba-')
    const yt = structuredClone(valid)
    yt.categories[0].questions[0] = {
      type: 'video',
      points: 100,
      prompt: 'p',
      media: { kind: 'youtube', videoId: 'aaaaaaaaaaa', start: 0, end: 5 },
    } as never
    expect(run('demo.json', yt).lines.join('\n')).toContain('YouTube')
  })
})

describe('totalSizeWarning', () => {
  it('avisa por encima de 250 KiB', () => {
    expect(totalSizeWarning(250 * 1024)).toBeNull()
    expect(totalSizeWarning(250 * 1024 + 1)).toContain('250 KiB')
  })
})
