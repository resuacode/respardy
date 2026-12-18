import {
  validateBank,
  type Bank,
  type Category,
  type Game,
  type Question,
  type Result,
  type ValidationError,
} from '../../domain'
import { newId } from '../editor/draftOps'

/** Preguntas marcadas de una categoría del banco (índices en `bank.categories[categoryIndex].questions`). */
export interface Selection {
  categoryIndex: number
  questionIndexes: number[]
}

export interface AddReport {
  /** Categorías añadidas. */
  categories: number
  /** Preguntas copiadas del banco. */
  questions: number
  /** Abiertas vacías de relleno (a completar). */
  filled: number
  renamed: { from: string; to: string }[]
  removedPlaceholders: number
}

export interface TooManyQuestions {
  category: string
  selected: number
  max: number
}

export type AddResult =
  { ok: true; game: Game; report: AddReport } | { ok: false; errors: TooManyQuestions[] }

const normalize = (name: string) => name.trim().toLocaleLowerCase('es')

/** Categoría marcador: todas sus preguntas son abiertas y están sin tocar. */
const isPlaceholder = (c: Category) =>
  c.questions.every(
    (q) =>
      q.type === 'open' &&
      q.prompt.trim() === '' &&
      (q.answer === undefined || q.answer === '') &&
      q.timeLimit === undefined,
  )

function uniqueName(name: string, taken: Set<string>): string {
  if (!taken.has(normalize(name))) return name
  for (let n = 2; ; n++) {
    const candidate = `${name} (${n})`
    if (!taken.has(normalize(candidate))) return candidate
  }
}

/** Añade al borrador las categorías o preguntas marcadas de un banco, adaptadas a sus filas. */
export function addFromBank(game: Game, bank: Bank, selection: Selection[]): AddResult {
  const picked = selection
    .map(({ categoryIndex, questionIndexes }) => {
      const category = bank.categories[categoryIndex]
      const indexes = [...new Set(questionIndexes)].filter((i) => category?.questions[i])
      return { category, questions: indexes.map((i) => category.questions[i]) }
    })
    .filter((p) => p.questions.length > 0)

  const max = game.rows.length
  const errors = picked
    .filter((p) => p.questions.length > max)
    .map((p) => ({ category: p.category.name, selected: p.questions.length, max }))
  if (errors.length > 0) return { ok: false, errors }

  if (picked.length === 0) {
    return {
      ok: true,
      game,
      report: { categories: 0, questions: 0, filled: 0, renamed: [], removedPlaceholders: 0 },
    }
  }

  const kept = game.categories.filter((c) => !isPlaceholder(c))
  const taken = new Set(kept.map((c) => normalize(c.name)))
  const renamed: AddReport['renamed'] = []
  let filled = 0
  let questions = 0

  const added = picked.map(({ category, questions: chosen }): Category => {
    const sorted = [...chosen].sort((a, b) => a.points - b.points)
    const rows = game.rows.map((points, i): Question => {
      const source = sorted[i]
      if (source) return { ...structuredClone(source), points }
      filled++
      return { type: 'open', points, prompt: '' }
    })
    questions += sorted.length
    const name = uniqueName(category.name, taken)
    taken.add(normalize(name))
    if (name !== category.name) renamed.push({ from: category.name, to: name })
    return { id: newId('c'), name, mode: category.mode, questions: rows }
  })

  return {
    ok: true,
    game: { ...game, categories: [...kept, ...added] },
    report: {
      categories: added.length,
      questions,
      filled,
      renamed,
      removedPlaceholders: game.categories.length - kept.length,
    },
  }
}

/** Convierte categorías del borrador en un banco válido (sin equipos, filas ni ajustes). */
export function exportBank(
  game: Game,
  categoryIndexes: number[],
  meta: { title: string; description?: string },
): Result<Bank, ValidationError[]> {
  const description = meta.description?.trim()
  const candidate = {
    schemaVersion: 1,
    id: newId('b'),
    title: meta.title,
    ...(description ? { description } : {}),
    categories: categoryIndexes.flatMap((i) =>
      game.categories[i] ? [structuredClone(game.categories[i])] : [],
    ),
  }
  return validateBank(candidate)
}

export const countQuestions = (bank: Bank): number =>
  bank.categories.reduce((total, c) => total + c.questions.length, 0)

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** Texto del aviso tras añadir (en español, con concordancia). */
export function describeReport(r: AddReport): string {
  const head = `${r.categories === 1 ? 'Añadida' : 'Añadidas'} ${plural(r.categories, 'categoría', 'categorías')} y ${plural(r.questions, 'pregunta', 'preguntas')}`
  const parts = [head]
  if (r.filled > 0) parts.push(`${r.filled} por completar`)
  for (const { from, to } of r.renamed) parts.push(`renombrada «${from}» a «${to}»`)
  if (r.removedPlaceholders > 0) {
    const n = r.removedPlaceholders
    parts.push(
      `${n === 1 ? 'se ha retirado' : 'se han retirado'} ${plural(n, 'categoría vacía', 'categorías vacías')}`,
    )
  }
  return parts.join('; ')
}
