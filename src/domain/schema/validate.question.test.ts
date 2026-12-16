import { describe, expect, it } from 'vitest'
import { buildCategory, buildGame, buildQuestion, buildTeam } from '../__fixtures__/builders'
import type { Question } from './question'
import { validateGame } from './validate'

/** Valida una partida cuya pregunta de 100 de c1 es `q`; devuelve los errores. */
function errorsFor(q: Record<string, unknown>) {
  const cat = buildCategory('c1', [100, 200], { name: 'Música' })
  cat.questions[0] = { points: 100, prompt: '¿?', ...q } as Question
  const r = validateGame(buildGame({ categories: [cat] }))
  return r.ok ? [] : r.error
}

const yt = (start: number, end: number, videoId = 'dQw4w9WgXcQ') => ({
  kind: 'youtube',
  videoId,
  start,
  end,
})

describe('validación de preguntas y fragmentos (US2-3, US2-4)', () => {
  it('acepta todos los tipos bien formados', () => {
    const valid = [
      { type: 'open', answer: 'x' },
      { type: 'choice', options: ['a', 'b'], correctIndex: 1 },
      { type: 'audio', media: yt(10, 20), revealSteps: [12, 15, 20] },
      { type: 'video', media: { kind: 'file', src: 'media/a.mp4', start: 0, end: 5 } },
      { type: 'video', media: { kind: 'file', src: 'https://x.es/a.mp4' } },
      { type: 'image', src: 'media/a.png' },
      { type: 'challenge', kind: 'drawing', secret: 'Paraguas' },
    ]
    for (const q of valid) expect(errorsFor(q)).toStrictEqual([])
  })

  it('US2-3: menos de 2 o más de 6 opciones, opción vacía o correctIndex fuera de rango', () => {
    const cases = [
      { type: 'choice', options: ['a'], correctIndex: 0 },
      { type: 'choice', options: ['1', '2', '3', '4', '5', '6', '7'], correctIndex: 0 },
      { type: 'choice', options: ['a', ''], correctIndex: 0 },
      { type: 'choice', options: ['a', 'b'], correctIndex: 2 },
    ]
    for (const q of cases) {
      const errors = errorsFor(q)
      expect(errors.length).toBe(1)
      expect(errors[0].location).toContain('Categoría 1 «Música» › pregunta de 100')
    }
  })

  it('US2-4: fragmento con inicio no anterior al fin', () => {
    expect(errorsFor({ type: 'video', media: yt(20, 20) })[0].message).toMatch(/inicio/i)
    expect(
      errorsFor({ type: 'video', media: { kind: 'file', src: 'a.mp4', start: 9, end: 3 } }).length,
    ).toBe(1)
  })

  it('videoId de YouTube inválido', () => {
    expect(errorsFor({ type: 'video', media: yt(0, 5, 'corto') }).length).toBe(1)
  })

  it('pasos de revelado no crecientes o fuera del fragmento', () => {
    expect(errorsFor({ type: 'audio', media: yt(10, 20), revealSteps: [15, 12] }).length).toBe(1)
    expect(errorsFor({ type: 'audio', media: yt(10, 20), revealSteps: [10, 15] }).length).toBe(1)
    expect(errorsFor({ type: 'audio', media: yt(10, 20), revealSteps: [15, 25] }).length).toBe(1)
  })

  it('reto sin secreto, tipo desconocido o enunciado vacío', () => {
    expect(errorsFor({ type: 'challenge', kind: 'mime', secret: ' ' }).length).toBe(1)
    expect(errorsFor({ type: 'karaoke' }).length).toBe(1)
    expect(errorsFor({ type: 'open', prompt: '' }).length).toBe(1)
  })

  it('color de equipo inválido', () => {
    const r = validateGame(buildGame({ teams: [buildTeam('a', { color: 'red' })] }))
    expect(!r.ok && r.error[0].location).toContain('Equipo 1 «Equipo A» › color')
  })

  it('la puntuación de la pregunta debe ser un entero positivo', () => {
    const cat = buildCategory('c1')
    cat.questions[0] = buildQuestion(-5)
    const r = validateGame(buildGame({ categories: [cat] }))
    expect(r.ok).toBe(false)
  })
})
