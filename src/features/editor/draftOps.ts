import type { Category, Game, Question, QuestionType, Team } from '../../domain'

/**
 * Operaciones puras de edición sobre un borrador con forma de `Game`.
 * No validan: la validez la decide siempre `validateGame`. Mantienen la comodidad
 * de edición `questions[i].points === rows[i]` en todas las categorías.
 */

const MAX_OPTIONS = 6
const MIN_OPTIONS = 2
const TEAM_COLORS = ['#e53935', '#1e88e5', '#43a047', '#fb8c00', '#8e24aa', '#00897b']

/** Identificador corto y único, p. ej. `c-3f9a1b2c`. */
export function newId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replaceAll('-', '').slice(0, 8)
      : Math.random().toString(16).slice(2, 10).padEnd(8, '0')
  return `${prefix}-${random}`
}

type Patch<T> = { [K in keyof T]?: T[K] | undefined }

/** Aplica un parche y elimina las claves cuyo valor sea `undefined`. */
function patched<T extends object>(target: T, patch: Patch<T>): T {
  const next: Record<string, unknown> = { ...target, ...patch }
  for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key]
  return next as T
}

const openQuestion = (points: number): Question => ({ type: 'open', points, prompt: '' })

function newCategory(n: number, rows: number[]): Category {
  return {
    id: newId('c'),
    name: `Categoría ${n}`,
    mode: 'team',
    questions: rows.map(openQuestion),
  }
}

function newTeam(n: number): Team {
  return { id: newId('t'), name: `Equipo ${n}`, color: TEAM_COLORS[(n - 1) % TEAM_COLORS.length] }
}

export function newDraftGame(): Game {
  const rows = [100, 200, 300]
  return {
    schemaVersion: 1,
    id: newId('g'),
    title: 'Partida nueva',
    rows,
    categories: [newCategory(1, rows)],
    teams: [newTeam(1), newTeam(2)],
    settings: { penalizeWrong: false, allowSteal: false, timerDefault: 30 },
  }
}

export function duplicateGame(game: Game): Game {
  const copy = structuredClone(game)
  copy.id = newId('g')
  copy.title = `${game.title} (copia)`
  copy.categories.forEach((c) => (c.id = newId('c')))
  copy.teams.forEach((t) => (t.id = newId('t')))
  return copy
}

export const setTitle = (game: Game, title: string): Game => ({ ...game, title })

export const setSetting = <K extends keyof Game['settings']>(
  game: Game,
  key: K,
  value: Game['settings'][K],
): Game => ({ ...game, settings: { ...game.settings, [key]: value } })

// ── Filas ────────────────────────────────────────────────────────────────

export function addRow(game: Game): Game {
  const value = Math.max(0, ...game.rows) + 100
  return {
    ...game,
    rows: [...game.rows, value],
    categories: game.categories.map((c) => ({
      ...c,
      questions: [...c.questions, openQuestion(value)],
    })),
  }
}

export function removeRow(game: Game, index: number): Game {
  if (game.rows.length <= 1) return game
  return {
    ...game,
    rows: game.rows.filter((_, i) => i !== index),
    categories: game.categories.map((c) => ({
      ...c,
      questions: c.questions.filter((_, i) => i !== index),
    })),
  }
}

export function setRowValue(game: Game, index: number, value: number): Game {
  return {
    ...game,
    rows: game.rows.map((r, i) => (i === index ? value : r)),
    categories: game.categories.map((c) => ({
      ...c,
      questions: c.questions.map((q, i) => (i === index ? { ...q, points: value } : q)),
    })),
  }
}

/** Reordena las preguntas de cada categoría según las filas, si cada fila tiene la suya. */
export function alignQuestionsToRows(game: Game): Game {
  let changed = false
  const categories = game.categories.map((c) => {
    const ordered = game.rows.map((r) => c.questions.find((q) => q.points === r))
    const aligned =
      ordered.length === c.questions.length && ordered.every((q): q is Question => q !== undefined)
    if (!aligned || ordered.every((q, i) => q === c.questions[i])) return c
    changed = true
    return { ...c, questions: ordered }
  })
  return changed ? { ...game, categories } : game
}

// ── Equipos ──────────────────────────────────────────────────────────────

export const addTeam = (game: Game): Game => ({
  ...game,
  teams: [...game.teams, newTeam(game.teams.length + 1)],
})

export function removeTeam(game: Game, index: number): Game {
  if (game.teams.length <= 1) return game
  return { ...game, teams: game.teams.filter((_, i) => i !== index) }
}

export const updateTeam = (game: Game, index: number, patch: Patch<Team>): Game => ({
  ...game,
  teams: game.teams.map((t, i) => (i === index ? patched(t, patch) : t)),
})

export const addMember = (game: Game, team: number): Game =>
  updateTeam(game, team, { members: [...(game.teams[team].members ?? []), ''] })

export function removeMember(game: Game, team: number, member: number): Game {
  const members = (game.teams[team].members ?? []).filter((_, i) => i !== member)
  return updateTeam(game, team, { members: members.length > 0 ? members : undefined })
}

export function moveMember(game: Game, team: number, member: number, delta: -1 | 1): Game {
  const members = [...(game.teams[team].members ?? [])]
  const target = member + delta
  if (target < 0 || target >= members.length) return game
  ;[members[member], members[target]] = [members[target], members[member]]
  return updateTeam(game, team, { members })
}

// ── Categorías ───────────────────────────────────────────────────────────

export const addCategory = (game: Game): Game => ({
  ...game,
  categories: [...game.categories, newCategory(game.categories.length + 1, game.rows)],
})

export function removeCategory(game: Game, index: number): Game {
  if (game.categories.length <= 1) return game
  return { ...game, categories: game.categories.filter((_, i) => i !== index) }
}

export const updateCategory = (
  game: Game,
  index: number,
  patch: Patch<Omit<Category, 'questions'>>,
): Game => ({
  ...game,
  categories: game.categories.map((c, i) =>
    i === index ? patched(c, patch as Patch<Category>) : c,
  ),
})

// ── Preguntas ────────────────────────────────────────────────────────────

const DEFAULT_MEDIA = { kind: 'youtube', videoId: '', start: 0, end: 30 } as const

function withQuestion(game: Game, cat: number, q: number, fn: (q: Question) => Question): Game {
  const old = game.categories[cat].questions[q]
  const next = fn(old)
  if (next === old) return game
  return {
    ...game,
    categories: game.categories.map((c, ci) =>
      ci === cat ? { ...c, questions: c.questions.map((x, qi) => (qi === q ? next : x)) } : c,
    ),
  }
}

/** Parche libre sobre una pregunta; los campos propios de cada tipo los valida el dominio. */
export const updateQuestion = (
  game: Game,
  cat: number,
  q: number,
  patch: Record<string, unknown>,
): Game => withQuestion(game, cat, q, (x) => patched(x, patch as Patch<Question>))

const TYPE_FIELDS: Record<QuestionType, Record<string, unknown>> = {
  open: {},
  choice: { options: ['', ''], correctIndex: 0 },
  audio: { media: DEFAULT_MEDIA },
  video: { media: DEFAULT_MEDIA },
  image: { src: '' },
  challenge: { kind: 'mime', secret: '' },
}

/** Cambia el tipo conservando enunciado, respuesta, tiempo y valor; descarta lo demás. */
export function setQuestionType(game: Game, cat: number, q: number, type: QuestionType): Game {
  if (game.categories[cat].questions[q].type === type) return game
  return withQuestion(game, cat, q, (old) => {
    const common = {
      type,
      points: old.points,
      prompt: old.prompt,
      answer: old.answer,
      timeLimit: old.timeLimit,
    }
    return patched(common, structuredClone(TYPE_FIELDS[type]) as Patch<typeof common>) as Question
  })
}

function withChoice(
  game: Game,
  cat: number,
  q: number,
  fn: (options: string[], correctIndex: number) => { options: string[]; correctIndex: number },
): Game {
  return withQuestion(game, cat, q, (x) =>
    x.type === 'choice' ? { ...x, ...fn(x.options, x.correctIndex) } : x,
  )
}

export const addOption = (game: Game, cat: number, q: number): Game =>
  withChoice(game, cat, q, (options, correctIndex) => ({
    options: options.length >= MAX_OPTIONS ? options : [...options, ''],
    correctIndex,
  }))

export const removeOption = (game: Game, cat: number, q: number, index: number): Game =>
  withChoice(game, cat, q, (options, correctIndex) => {
    if (options.length <= MIN_OPTIONS) return { options, correctIndex }
    const next = options.filter((_, i) => i !== index)
    if (index === correctIndex) return { options: next, correctIndex: 0 }
    return { options: next, correctIndex: index < correctIndex ? correctIndex - 1 : correctIndex }
  })

export const setCorrect = (game: Game, cat: number, q: number, index: number): Game =>
  withChoice(game, cat, q, (options) => ({ options, correctIndex: index }))

/** Cambia el origen del medio (YouTube ⇄ archivo o URL) conservando inicio y fin. */
export function setMediaKind(game: Game, cat: number, q: number, kind: 'youtube' | 'file'): Game {
  return withQuestion(game, cat, q, (x) => {
    if (x.type !== 'audio' && x.type !== 'video') return x
    if (x.media.kind === kind) return x
    const { start, end } = x.media
    const media =
      kind === 'youtube'
        ? { kind, videoId: '', start: start ?? 0, end: end ?? 30 }
        : patched(
            { kind, src: '' } as { kind: 'file'; src: string; start?: number; end?: number },
            {
              start,
              end,
            },
          )
    return { ...x, media } as Question
  })
}
