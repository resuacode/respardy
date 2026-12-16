import { z } from 'zod'
import { nonEmpty } from './common'

// data-model.md › Media
const YoutubeMediaSchema = z.object({
  kind: z.literal('youtube'),
  videoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
  start: z.number().min(0),
  end: z.number().positive(),
})

const FileMediaSchema = z.object({
  kind: z.literal('file'),
  src: nonEmpty,
  start: z.number().min(0).optional(),
  end: z.number().positive().optional(),
})

/** data-model.md › Media: si hay inicio y fin, el inicio debe ser anterior al fin. */
export const MediaSchema = z
  .discriminatedUnion('kind', [YoutubeMediaSchema, FileMediaSchema])
  .superRefine((m, ctx) => {
    if (m.start !== undefined && m.end !== undefined && m.start >= m.end) {
      ctx.addIssue({
        code: 'custom',
        message: `El inicio (${m.start} s) debe ser anterior al fin (${m.end} s)`,
      })
    }
  })

export type Media = z.infer<typeof MediaSchema>
