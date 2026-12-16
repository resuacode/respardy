import type { Question } from '../domain'

export type AvQuestion = Extract<Question, { type: 'audio' | 'video' }>

/** Tramo audible/visible de una pregunta en una pista dada (segundos). */
export interface Clip {
  start: number
  /** Segundo en el que se detiene; `null` = hasta el final del archivo. */
  limit: number | null
  /** Número de pistas progresivas (0 = sin pistas). */
  stepCount: number
}

export function getClip(question: AvQuestion, step: number): Clip {
  const { media } = question
  const start = media.start ?? 0
  const steps = question.type === 'audio' ? (question.revealSteps ?? []) : []
  if (steps.length === 0) return { start, limit: media.end ?? null, stepCount: 0 }
  const index = Math.min(Math.max(step, 0), steps.length - 1)
  return { start, limit: steps[index]!, stepCount: steps.length }
}

/** URL de un archivo propio: las rutas relativas cuelgan de la base de la aplicación. */
export function fileUrl(src: string, base: string): string {
  if (/^https?:\/\//i.test(src)) return src
  return `${base.replace(/\/+$/, '')}/${src.replace(/^\/+/, '')}`
}

/** Parámetros del reproductor incrustado de YouTube: sin interfaz que pueda desvelar la respuesta. */
export function youtubePlayerVars(origin: string) {
  return {
    controls: 0,
    rel: 0,
    disablekb: 1,
    fs: 0,
    iv_load_policy: 3,
    cc_load_policy: 0,
    modestbranding: 1,
    playsinline: 1,
    origin,
  }
}
