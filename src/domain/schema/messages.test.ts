import { describe, expect, it } from 'vitest'
import { buildCategory, buildGame, buildTeam } from '../__fixtures__/builders'
import type { Question } from './question'
import { validateGame } from './validate'

describe('mensajes de validación (FR-008, SC-005)', () => {
  it('la ubicación de una pregunta indica categoría, nombre, valor y campo', () => {
    const cat = buildCategory('c1', [100, 200, 300], { name: 'Música' })
    cat.questions[2] = {
      type: 'choice',
      points: 300,
      prompt: '¿?',
      options: ['a'],
      correctIndex: 0,
    } as Question
    const game = buildGame({
      rows: [100, 200, 300],
      categories: [buildCategory('c0', [100, 200, 300]), cat],
    })
    const r = validateGame(game)
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.error[0].location).toBe('Categoría 2 «Música» › pregunta de 300 › opciones')
      expect(r.error[0].path).toStrictEqual(['categories', 1, 'questions', 2, 'options'])
      expect(r.error[0].message).toMatch(/al menos 2/i)
    }
  })

  it('la ubicación de un equipo indica posición, nombre y campo', () => {
    const r = validateGame(
      buildGame({ teams: [buildTeam('a'), buildTeam('b', { name: 'Azules', color: 'x' })] }),
    )
    expect(!r.ok && r.error[0].location).toBe('Equipo 2 «Azules» › color')
  })

  it('los campos de primer nivel y de ajustes se nombran en español', () => {
    const r = validateGame({ ...buildGame(), title: '', settings: { timerDefault: -1 } })
    expect(!r.ok && r.error.map((e) => e.location).sort()).toStrictEqual([
      'Ajustes › tiempo por defecto',
      'Título',
    ])
  })

  it('un campo obligatorio ausente da un mensaje en español', () => {
    const input: Record<string, unknown> = { ...buildGame() }
    delete input.title
    const r = validateGame(input)
    expect(!r.ok && r.error[0].message).toMatch(/obligatorio/i)
  })

  it('una categoría sin nombre usa solo su posición', () => {
    const r = validateGame(
      buildGame({ categories: [buildCategory('c1', [100, 200], { name: '' })] }),
    )
    expect(!r.ok && r.error[0].location).toBe('Categoría 1 › nombre')
  })

  it('un fragmento se ubica dentro de su pregunta', () => {
    const cat = buildCategory('c1', [100, 200], { name: 'Cine' })
    cat.questions[1] = {
      type: 'video',
      points: 200,
      prompt: '¿?',
      media: { kind: 'youtube', videoId: 'dQw4w9WgXcQ', start: 5, end: 1 },
    } as Question
    const r = validateGame(buildGame({ categories: [cat] }))
    expect(!r.ok && r.error[0].location).toBe('Categoría 1 «Cine» › pregunta de 200 › fragmento')
  })
})

describe('mensajes por tipo de problema', () => {
  const messageFor = (input: unknown) => {
    const r = validateGame(input)
    return r.ok ? [] : r.error.map((e) => `${e.location}: ${e.message}`)
  }

  it('tipo incorrecto, entero y valores admitidos', () => {
    expect(messageFor({ ...buildGame(), title: 5 })).toStrictEqual(['Título: Debe ser un texto'])
    expect(messageFor({ ...buildGame(), rows: [100.5, 200] })).toContain(
      'Filas › valor 1: Debe ser un número entero',
    )
    const cat = { ...buildCategory('c1'), mode: 'solo' }
    expect(messageFor({ ...buildGame(), categories: [cat] })).toStrictEqual([
      'Categoría 1 «Categoría c1» › modo: Valor no válido (se admite: team, individual)',
    ])
  })

  it('mínimos numéricos inclusivos y exclusivos, y máximos de listas', () => {
    const cat = buildCategory('c1', [100, 200], { name: 'Cine' })
    cat.questions[0] = {
      type: 'video',
      points: 100,
      prompt: '¿?',
      media: { kind: 'youtube', videoId: 'dQw4w9WgXcQ', start: -1, end: 0 },
    } as Question
    expect(messageFor(buildGame({ categories: [cat] }))).toStrictEqual([
      'Categoría 1 «Cine» › pregunta de 100 › fragmento › inicio: Debe ser mayor o igual que 0',
      'Categoría 1 «Cine» › pregunta de 100 › fragmento › fin: Debe ser mayor que 0',
    ])
    cat.questions[0] = {
      type: 'choice',
      points: 100,
      prompt: '¿?',
      options: ['1', '2', '3', '4', '5', '6', '7'],
      correctIndex: 0,
    } as Question
    expect(messageFor(buildGame({ categories: [cat] }))[0]).toMatch(/como máximo 6/)
  })

  it('formato de vídeo de YouTube, miembros vacíos y pasos de revelado', () => {
    const cat = buildCategory('c1', [100, 200], { name: 'Música' })
    cat.questions[0] = {
      type: 'audio',
      points: 100,
      prompt: '¿?',
      media: { kind: 'youtube', videoId: 'x', start: 0, end: 5 },
      revealSteps: [0],
    } as Question
    const team = buildTeam('a', { members: ['Ana', ''] })
    expect(messageFor(buildGame({ categories: [cat], teams: [team] }))).toStrictEqual([
      'Categoría 1 «Música» › pregunta de 100 › fragmento › vídeo de YouTube: Debe ser un código de vídeo de YouTube de 11 caracteres',
      'Categoría 1 «Música» › pregunta de 100 › paso 1: Debe ser mayor que 0',
      'Categoría 1 «Música» › pregunta de 100 › pasos de revelado: Los pasos deben estar dentro del fragmento (después del inicio y hasta el fin)',
      'Equipo 1 «Equipo A» › miembro 2: No puede estar vacío',
    ])
  })

  it('pregunta sin puntuación numérica se ubica por posición', () => {
    const cat = buildCategory('c1', [100, 200], { name: 'Cine' })
    ;(cat.questions[1] as Record<string, unknown>).points = 'doscientos'
    expect(messageFor(buildGame({ categories: [cat] }))).toStrictEqual([
      'Categoría 1 «Cine» › pregunta 2 › puntuación: Debe ser un número',
    ])
  })

  it('una partida que no es un objeto se ubica en la raíz', () => {
    expect(messageFor([])).toStrictEqual(['Partida: Debe ser un objeto JSON'])
  })
})
