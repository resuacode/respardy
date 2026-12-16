import { describe, expect, it } from 'vitest'
import { validateGame, type Game } from '../../domain'
import { buildGame } from '../../domain/__fixtures__/builders'
import {
  addCategory,
  addMember,
  addOption,
  addRow,
  addTeam,
  alignQuestionsToRows,
  duplicateGame,
  moveMember,
  newDraftGame,
  newId,
  removeCategory,
  removeMember,
  removeOption,
  removeRow,
  removeTeam,
  setCorrect,
  setMediaKind,
  setQuestionType,
  setRowValue,
  updateCategory,
  updateQuestion,
  updateTeam,
} from './draftOps'

const rowsOf = (g: Game) => g.categories.map((c) => c.questions.map((q) => q.points))

describe('newDraftGame', () => {
  it('crea la estructura inicial de la spec', () => {
    const g = newDraftGame()
    expect(g.title).toBe('Partida nueva')
    expect(g.rows).toStrictEqual([100, 200, 300])
    expect(g.teams.map((t) => t.name)).toStrictEqual(['Equipo 1', 'Equipo 2'])
    expect(g.categories).toHaveLength(1)
    expect(g.categories[0].mode).toBe('team')
    expect(g.categories[0].questions.map((q) => [q.type, q.points, q.prompt])).toStrictEqual([
      ['open', 100, ''],
      ['open', 200, ''],
      ['open', 300, ''],
    ])
  })

  it('es válida salvo los enunciados vacíos', () => {
    const r = validateGame(newDraftGame())
    expect(!r.ok && r.error.every((e) => e.path.at(-1) === 'prompt')).toBe(true)
    expect(!r.ok && r.error).toHaveLength(3)
  })

  it('genera ids distintos cada vez', () => {
    expect(newDraftGame().id).not.toBe(newDraftGame().id)
    expect(newId('c')).toMatch(/^c-/)
  })
})

describe('filas (invariante questions[i].points === rows[i])', () => {
  it('añadir una fila añade una pregunta en cada categoría', () => {
    const g = addRow(addCategory(newDraftGame()))
    expect(g.rows).toStrictEqual([100, 200, 300, 400])
    expect(rowsOf(g)).toStrictEqual([
      [100, 200, 300, 400],
      [100, 200, 300, 400],
    ])
  })

  it('cambiar el valor de una fila actualiza sus preguntas', () => {
    const g = setRowValue(addCategory(newDraftGame()), 1, 250)
    expect(g.rows).toStrictEqual([100, 250, 300])
    expect(rowsOf(g)).toStrictEqual([
      [100, 250, 300],
      [100, 250, 300],
    ])
  })

  it('quitar una fila quita sus preguntas, y nunca la última', () => {
    const g = removeRow(newDraftGame(), 0)
    expect(g.rows).toStrictEqual([200, 300])
    expect(rowsOf(g)).toStrictEqual([[200, 300]])
    expect(removeRow(removeRow(g, 0), 0).rows).toStrictEqual([300])
    const one = removeRow(removeRow(g, 0), 0)
    expect(removeRow(one, 0)).toBe(one)
  })

  it('no muta la entrada', () => {
    const g = newDraftGame()
    const copy = structuredClone(g)
    addRow(g)
    removeRow(g, 0)
    setRowValue(g, 0, 5)
    expect(g).toStrictEqual(copy)
  })
})

describe('equipos y miembros', () => {
  it('alta con nombre y color propios; baja con mínimo 1', () => {
    const g = addTeam(newDraftGame())
    expect(g.teams).toHaveLength(3)
    expect(g.teams[2].name).toBe('Equipo 3')
    expect(new Set(g.teams.map((t) => t.id)).size).toBe(3)
    const one = removeTeam(removeTeam(g, 0), 0)
    expect(one.teams).toHaveLength(1)
    expect(removeTeam(one, 0)).toBe(one)
  })

  it('actualiza campos de un equipo', () => {
    expect(
      updateTeam(newDraftGame(), 0, { name: 'Rojos', color: '#ff0000' }).teams[0],
    ).toMatchObject({
      name: 'Rojos',
      color: '#ff0000',
    })
  })

  it('miembros: añadir, editar, quitar y reordenar; sin miembros no hay clave', () => {
    let g = addMember(addMember(newDraftGame(), 0), 0)
    expect(g.teams[0].members).toStrictEqual(['', ''])
    g = updateTeam(g, 0, { members: ['Ana', 'Bea'] })
    g = moveMember(g, 0, 1, -1)
    expect(g.teams[0].members).toStrictEqual(['Bea', 'Ana'])
    expect(moveMember(g, 0, 0, -1)).toBe(g)
    expect(moveMember(g, 0, 1, 1)).toBe(g)
    g = removeMember(removeMember(g, 0, 0), 0, 0)
    expect(g.teams[0]).not.toHaveProperty('members')
  })
})

describe('categorías', () => {
  it('alta con una pregunta por fila; baja con mínimo 1; cambio de modo', () => {
    const g = addCategory(newDraftGame())
    expect(g.categories[1].name).toBe('Categoría 2')
    expect(g.categories[1].questions.map((q) => q.points)).toStrictEqual([100, 200, 300])
    expect(updateCategory(g, 1, { mode: 'individual' }).categories[1].mode).toBe('individual')
    const one = removeCategory(g, 0)
    expect(one.categories).toHaveLength(1)
    expect(removeCategory(one, 0)).toBe(one)
  })
})

describe('preguntas', () => {
  const base = () =>
    updateQuestion(newDraftGame(), 0, 0, { prompt: 'P', answer: 'R', timeLimit: 20 })

  it('cambiar de tipo conserva los campos comunes y descarta los propios', () => {
    const choice = setQuestionType(base(), 0, 0, 'choice')
    expect(choice.categories[0].questions[0]).toStrictEqual({
      type: 'choice',
      points: 100,
      prompt: 'P',
      answer: 'R',
      timeLimit: 20,
      options: ['', ''],
      correctIndex: 0,
    })
    const video = setQuestionType(choice, 0, 0, 'video')
    const q = video.categories[0].questions[0]
    expect(q).toMatchObject({ type: 'video', prompt: 'P', answer: 'R', timeLimit: 20 })
    expect(q).not.toHaveProperty('options')
    expect(q).toHaveProperty('media')
    expect(setQuestionType(video, 0, 0, 'image').categories[0].questions[0]).toMatchObject({
      src: '',
    })
    expect(setQuestionType(video, 0, 0, 'challenge').categories[0].questions[0]).toMatchObject({
      kind: 'mime',
      secret: '',
    })
    expect(setQuestionType(video, 0, 0, 'audio').categories[0].questions[0]).toHaveProperty('media')
    expect(setQuestionType(video, 0, 0, 'open').categories[0].questions[0]).not.toHaveProperty(
      'media',
    )
  })

  it('el mismo tipo no cambia nada', () => {
    const g = base()
    expect(setQuestionType(g, 0, 0, 'open')).toBe(g)
  })

  it('vaciar la respuesta o el tiempo quita la clave', () => {
    const g = updateQuestion(base(), 0, 0, { answer: undefined, timeLimit: undefined })
    expect(g.categories[0].questions[0]).toStrictEqual({
      type: 'open',
      points: 100,
      prompt: 'P',
    })
  })

  describe('opciones', () => {
    const choice = () => setQuestionType(base(), 0, 0, 'choice')
    const opts = (g: Game) =>
      g.categories[0].questions[0] as { options: string[]; correctIndex: number }

    it('de 2 a 6', () => {
      let g = choice()
      for (let i = 0; i < 10; i++) g = addOption(g, 0, 0)
      expect(opts(g).options).toHaveLength(6)
      for (let i = 0; i < 10; i++) g = removeOption(g, 0, 0, 0)
      expect(opts(g).options).toHaveLength(2)
    })

    it('quitar una anterior mantiene la correcta; quitar la correcta marca la primera', () => {
      let g = updateQuestion(choice(), 0, 0, { options: ['a', 'b', 'c'], correctIndex: 2 })
      g = removeOption(g, 0, 0, 0)
      expect(opts(g)).toMatchObject({ options: ['b', 'c'], correctIndex: 1 })
      g = setCorrect(addOption(g, 0, 0), 0, 0, 1)
      g = removeOption(g, 0, 0, 1)
      expect(opts(g).correctIndex).toBe(0)
    })
  })

  it('cambiar el origen del medio conserva inicio y fin', () => {
    const g = setQuestionType(base(), 0, 0, 'video')
    const file = setMediaKind(g, 0, 0, 'file')
    expect(file.categories[0].questions[0]).toMatchObject({
      media: { kind: 'file', src: '', start: 0, end: 30 },
    })
    expect(setMediaKind(file, 0, 0, 'youtube').categories[0].questions[0]).toMatchObject({
      media: { kind: 'youtube', videoId: '', start: 0, end: 30 },
    })
    expect(setMediaKind(file, 0, 0, 'file')).toBe(file)
    expect(setMediaKind(base(), 0, 0, 'file').categories[0].questions[0]).not.toHaveProperty(
      'media',
    )
  })
})

describe('duplicateGame', () => {
  it('copia independiente con título e ids nuevos', () => {
    const g = newDraftGame()
    const d = duplicateGame(g)
    expect(d.title).toBe('Partida nueva (copia)')
    expect(d.id).not.toBe(g.id)
    expect(d.categories[0].id).not.toBe(g.categories[0].id)
    expect(d.teams[0].id).not.toBe(g.teams[0].id)
    const edited = updateQuestion(d, 0, 0, { prompt: 'x' })
    expect(g.categories[0].questions[0].prompt).toBe('')
    expect(edited.categories[0].questions[0].prompt).toBe('x')
  })
})

describe('alignQuestionsToRows', () => {
  it('reordena las preguntas por fila cuando es posible', () => {
    const g = buildGame({ rows: [100, 200] })
    g.categories[0].questions.reverse()
    expect(rowsOf(alignQuestionsToRows(g))[0]).toStrictEqual([100, 200])
  })

  it('no toca lo que no se puede alinear', () => {
    const g = buildGame({ rows: [100, 200] })
    g.categories[0].questions[0].points = 999
    expect(alignQuestionsToRows(g)).toBe(g)
  })
})
