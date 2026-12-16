import { describe, expect, it } from 'vitest'
import { validateGame, type ValidationError } from '../../domain'
import {
  buildCategory,
  buildGame,
  buildQuestion,
  buildTeam,
} from '../../domain/__fixtures__/builders'
import { anchorFor, fieldId, groupErrors } from './errorAnchors'

const err = (path: (string | number)[]): ValidationError => ({ location: 'x', message: 'm', path })

describe('fieldId', () => {
  it('serializa el path como id de DOM', () => {
    expect(fieldId(['categories', 1, 'questions', 0, 'options'])).toBe(
      'f-categories-1-questions-0-options',
    )
    expect(fieldId([])).toBe('f')
  })
})

describe('anchorFor', () => {
  it('un campo pintado es su propia ancla', () => {
    expect(anchorFor(['title'])).toStrictEqual(['title'])
    expect(anchorFor(['teams', 1, 'color'])).toStrictEqual(['teams', 1, 'color'])
    expect(anchorFor(['categories', 0, 'questions', 2, 'media', 'start'])).toStrictEqual([
      'categories',
      0,
      'questions',
      2,
      'media',
      'start',
    ])
  })

  it('sube hasta el bloque más cercano cuando el campo no se pinta', () => {
    expect(anchorFor(['categories', 0, 'id'])).toStrictEqual(['categories', 0])
    expect(anchorFor(['teams', 1, 'id'])).toStrictEqual(['teams', 1])
    expect(anchorFor(['categories', 0, 'questions', 1, 'points'])).toStrictEqual([
      'categories',
      0,
      'questions',
      1,
    ])
    expect(anchorFor(['id'])).toStrictEqual([])
    expect(anchorFor(['schemaVersion'])).toStrictEqual([])
  })

  it('agrupa por id de ancla', () => {
    const a = err(['categories', 0, 'id'])
    const b = err(['categories', 0])
    const c = err(['title'])
    const groups = groupErrors([a, b, c])
    expect(groups.get('f-categories-0')).toStrictEqual([a, b])
    expect(groups.get('f-title')).toStrictEqual([c])
  })
})

describe('SC-002: ningún error de validación queda sin ancla', () => {
  const rows = [100, 200]
  const withQuestion = (q: Record<string, unknown>) => {
    const cat = buildCategory('c1', rows, { name: 'Cine' })
    cat.questions[0] = { ...buildQuestion(100), ...q } as never
    return buildGame({ categories: [cat] })
  }
  const yt = { kind: 'youtube', videoId: 'dQw4w9WgXcQ', start: 1, end: 5 }
  const broken: Record<string, unknown> = {
    'título vacío': { ...buildGame(), title: '' },
    'fila repetida': buildGame({ rows: [100, 100] }),
    'fila no entera': { ...buildGame(), rows: [100.5, 200] },
    'sin filas': { ...buildGame(), rows: [] },
    'categoría repetida': buildGame({
      categories: [buildCategory('c1'), buildCategory('c1')],
    }),
    'categoría sin nombre': buildGame({ categories: [buildCategory('c1', rows, { name: '' })] }),
    'categoría sin preguntas': {
      ...buildGame(),
      categories: [{ ...buildCategory('c1'), questions: [] }],
    },
    'falta pregunta de una fila': buildGame({
      categories: [{ ...buildCategory('c1'), questions: [buildQuestion(100)] }],
    }),
    'pregunta sin fila': withQuestion({ points: 150 }),
    'pregunta repetida': buildGame({
      categories: [{ ...buildCategory('c1'), questions: [buildQuestion(100), buildQuestion(100)] }],
    }),
    'modo inválido': { ...buildGame(), categories: [{ ...buildCategory('c1'), mode: 'x' }] },
    'equipo con color malo': buildGame({ teams: [buildTeam('a', { color: 'rojo' })] }),
    'equipos repetidos': buildGame({ teams: [buildTeam('a'), buildTeam('a')] }),
    'sin equipos': { ...buildGame(), teams: [] },
    'miembro vacío': buildGame({ teams: [buildTeam('a', { members: ['Ana', ''] })] }),
    ajustes: { ...buildGame(), settings: { timerDefault: -1, allowSteal: 3 } },
    'enunciado vacío': withQuestion({ prompt: '' }),
    'tiempo inválido': withQuestion({ timeLimit: 0 }),
    'opciones pocas': withQuestion({ type: 'choice', options: ['a'], correctIndex: 0 }),
    'opciones muchas': withQuestion({
      type: 'choice',
      options: ['1', '2', '3', '4', '5', '6', '7'],
      correctIndex: 0,
    }),
    'opción vacía': withQuestion({ type: 'choice', options: ['a', ''], correctIndex: 0 }),
    'correcta inexistente': withQuestion({ type: 'choice', options: ['a', 'b'], correctIndex: 5 }),
    'fragmento invertido': withQuestion({ type: 'video', media: { ...yt, start: 9, end: 2 } }),
    'videoId malo': withQuestion({ type: 'video', media: { ...yt, videoId: 'x' } }),
    'archivo sin src': withQuestion({ type: 'video', media: { kind: 'file', src: '' } }),
    'medio ausente': withQuestion({ type: 'audio' }),
    'origen desconocido': withQuestion({ type: 'audio', media: { kind: 'otro' } }),
    'pasos no crecientes': withQuestion({ type: 'audio', media: yt, revealSteps: [4, 3] }),
    'pasos fuera': withQuestion({ type: 'audio', media: yt, revealSteps: [50] }),
    'imagen sin src': withQuestion({ type: 'image', src: '' }),
    'reto sin secreto': withQuestion({ type: 'challenge', kind: 'mime', secret: '' }),
    'reto de tipo malo': withQuestion({ type: 'challenge', kind: 'x', secret: 's' }),
    'tipo desconocido': withQuestion({ type: 'quiz' }),
    'no es objeto': 42,
  }

  it.each(Object.entries(broken))('%s', (_name, input) => {
    const r = validateGame(input)
    expect(r.ok).toBe(false)
    if (r.ok) return
    for (const e of r.error) {
      const anchor = anchorFor(e.path)
      expect(e.path.slice(0, anchor.length)).toStrictEqual(anchor)
      // Excepto errores de la partida entera, el ancla es un campo o bloque concreto
      if (e.path.length > 0 && !['id', 'schemaVersion'].includes(String(e.path[0]))) {
        expect(anchor.length).toBeGreaterThan(0)
      }
    }
  })
})
