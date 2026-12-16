import { z } from 'zod'
import { nonEmpty } from './common'

// data-model.md › Team
export const TeamSchema = z.object({
  id: nonEmpty,
  name: nonEmpty,
  color: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/),
  members: z.array(nonEmpty).optional(),
})

export type Team = z.infer<typeof TeamSchema>
