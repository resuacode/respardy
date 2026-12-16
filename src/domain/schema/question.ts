import { z } from 'zod'
import { nonEmpty, positiveInt } from './common'
import { MediaSchema } from './media'

// data-model.md › Question (campos comunes)
const base = {
  points: positiveInt,
  prompt: nonEmpty,
  answer: z.string().optional(),
  timeLimit: positiveInt.optional(),
}

const OpenQuestionSchema = z.object({ type: z.literal('open'), ...base })

const ChoiceQuestionSchema = z
  .object({
    type: z.literal('choice'),
    ...base,
    options: z.array(nonEmpty).min(2).max(6),
    correctIndex: z.number().int().min(0),
  })
  .superRefine((q, ctx) => {
    if (q.correctIndex >= q.options.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['correctIndex'],
        message: `La opción correcta (${q.correctIndex + 1}) no existe: solo hay ${q.options.length} opciones`,
      })
    }
  })

const AudioQuestionSchema = z
  .object({
    type: z.literal('audio'),
    ...base,
    media: MediaSchema,
    revealSteps: z.array(z.number().positive()).optional(),
  })
  .superRefine((q, ctx) => {
    const steps = q.revealSteps
    if (!steps) return
    const increasing = steps.every((v, i) => i === 0 || v > steps[i - 1])
    if (!increasing) {
      ctx.addIssue({
        code: 'custom',
        path: ['revealSteps'],
        message: 'Los pasos deben ser crecientes',
      })
    }
    const { start = 0, end = Infinity } = q.media
    if (steps.some((v) => v <= start || v > end)) {
      ctx.addIssue({
        code: 'custom',
        path: ['revealSteps'],
        message: 'Los pasos deben estar dentro del fragmento (después del inicio y hasta el fin)',
      })
    }
  })

const VideoQuestionSchema = z.object({ type: z.literal('video'), ...base, media: MediaSchema })

const ImageQuestionSchema = z.object({ type: z.literal('image'), ...base, src: nonEmpty })

const ChallengeQuestionSchema = z.object({
  type: z.literal('challenge'),
  ...base,
  kind: z.enum(['imitation', 'drawing', 'mime']),
  secret: nonEmpty,
})

export const QuestionSchema = z.discriminatedUnion('type', [
  OpenQuestionSchema,
  ChoiceQuestionSchema,
  AudioQuestionSchema,
  VideoQuestionSchema,
  ImageQuestionSchema,
  ChallengeQuestionSchema,
])

export type Question = z.infer<typeof QuestionSchema>
export type QuestionType = Question['type']
