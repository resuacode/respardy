import { z } from 'zod'
import { nonEmpty } from './common'
import { CategorySchema, SCHEMA_VERSION } from './game'
import { checkQuestionPoints } from './points'

// data-model.md › Bank
export const BankSchema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    id: nonEmpty,
    title: nonEmpty,
    description: z.string().optional(),
    categories: z.array(CategorySchema).min(1),
  })
  .superRefine((bank, ctx) => {
    bank.categories.forEach((c, i) => checkQuestionPoints(c, ctx, ['categories', i]))
  })

export type Bank = z.infer<typeof BankSchema>
