import type { z } from 'zod'

type Ctx = z.RefinementCtx
interface CategoryLike {
  questions: { points: number }[]
}

/**
 * Reglas de puntuación de las preguntas de una categoría:
 * sin repetidos y, si se indican filas (partida), exactamente una por fila.
 */
export function checkQuestionPoints(
  category: CategoryLike,
  ctx: Ctx,
  base: (string | number)[],
  rows?: number[],
) {
  const seen = new Set<number>()
  category.questions.forEach((q, qi) => {
    if (seen.has(q.points)) {
      ctx.addIssue({
        code: 'custom',
        path: [...base, 'questions', qi, 'points'],
        message: `La pregunta de ${q.points} está repetida`,
      })
    } else if (rows && !rows.includes(q.points)) {
      ctx.addIssue({
        code: 'custom',
        path: [...base, 'questions', qi, 'points'],
        message: `No hay ninguna fila de ${q.points} puntos`,
      })
    }
    seen.add(q.points)
  })
  for (const v of rows ?? []) {
    if (!seen.has(v)) {
      ctx.addIssue({
        code: 'custom',
        path: [...base, 'questions'],
        message: `Falta la pregunta de ${v}`,
      })
    }
  }
}

/** Añade un issue por cada elemento cuya clave ya apareció antes. */
export function checkUnique<T>(
  items: T[],
  key: (item: T) => string,
  ctx: Ctx,
  pathOf: (i: number) => (string | number)[],
  message: (item: T) => string,
) {
  const seen = new Set<string>()
  items.forEach((item, i) => {
    const k = key(item)
    if (seen.has(k)) ctx.addIssue({ code: 'custom', path: pathOf(i), message: message(item) })
    seen.add(k)
  })
}
