import { z } from 'zod'

/** Estado de reproducción de la pregunta abierta (efímero; specs/005-media-playback/data-model.md). */
export const playbackSchema = z.object({
  status: z.enum(['idle', 'playing', 'paused', 'ended', 'error']),
  step: z.number().int().min(0),
  blocked: z.boolean(),
  error: z.string().nullable(),
})
export type PlaybackView = z.infer<typeof playbackSchema>

export const MEDIA_COMMANDS = ['play', 'pause', 'replay', 'nextStep', 'retry'] as const
export type MediaCommand = (typeof MEDIA_COMMANDS)[number]

export const INITIAL_PLAYBACK: PlaybackView = {
  status: 'idle',
  step: 0,
  blocked: false,
  error: null,
}
