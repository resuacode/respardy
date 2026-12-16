import type { ValidationError } from '../../domain'

type Path = (string | number)[]

/**
 * Anclas que el editor pinta (campos y bloques), con los índices como `#`.
 * Un error cuyo path no esté aquí se muestra en el ancla más cercana por encima.
 */
const ANCHORS = new Set<string>([
  'title',
  'rows',
  'rows.#',
  'teams',
  'teams.#',
  'teams.#.name',
  'teams.#.color',
  'teams.#.members',
  'teams.#.members.#',
  'settings',
  'settings.penalizeWrong',
  'settings.allowSteal',
  'settings.timerDefault',
  'categories',
  'categories.#',
  'categories.#.name',
  'categories.#.mode',
  'categories.#.questions',
  'categories.#.questions.#',
  'categories.#.questions.#.type',
  'categories.#.questions.#.prompt',
  'categories.#.questions.#.answer',
  'categories.#.questions.#.timeLimit',
  'categories.#.questions.#.options',
  'categories.#.questions.#.options.#',
  'categories.#.questions.#.correctIndex',
  'categories.#.questions.#.media',
  'categories.#.questions.#.media.kind',
  'categories.#.questions.#.media.videoId',
  'categories.#.questions.#.media.src',
  'categories.#.questions.#.media.start',
  'categories.#.questions.#.media.end',
  'categories.#.questions.#.revealSteps',
  'categories.#.questions.#.src',
  'categories.#.questions.#.kind',
  'categories.#.questions.#.secret',
])

const shape = (path: Path) => path.map((s) => (typeof s === 'number' ? '#' : s)).join('.')

/** Id de DOM del campo o bloque que corresponde a un path. */
export function fieldId(path: Path): string {
  return path.length === 0 ? 'f' : `f-${path.join('-')}`
}

/** Path del campo o bloque pintado más cercano (el propio path, o el de un ancestro). */
export function anchorFor(path: Path): Path {
  for (let n = path.length; n > 0; n--) {
    const candidate = path.slice(0, n)
    if (ANCHORS.has(shape(candidate))) return candidate
  }
  return []
}

/** Errores agrupados por id de su ancla. */
export function groupErrors(errors: ValidationError[]): Map<string, ValidationError[]> {
  const groups = new Map<string, ValidationError[]>()
  for (const e of errors) {
    const id = fieldId(anchorFor(e.path))
    groups.set(id, [...(groups.get(id) ?? []), e])
  }
  return groups
}
