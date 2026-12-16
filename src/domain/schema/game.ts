import { z } from 'zod'
import { nonEmpty, positiveInt } from './common'
import { checkQuestionPoints, checkUnique } from './points'
import { QuestionSchema } from './question'
import { TeamSchema } from './team'

export const SCHEMA_VERSION = 1

// data-model.md › Settings
export const DEFAULT_SETTINGS = { penalizeWrong: false, allowSteal: false, timerDefault: 30 }

export const SettingsSchema = z
  .object({
    penalizeWrong: z.boolean().default(DEFAULT_SETTINGS.penalizeWrong),
    allowSteal: z.boolean().default(DEFAULT_SETTINGS.allowSteal),
    timerDefault: positiveInt.default(DEFAULT_SETTINGS.timerDefault),
  })
  .default(DEFAULT_SETTINGS)

// data-model.md › Category
export const CategorySchema = z.object({
  id: nonEmpty,
  name: nonEmpty,
  mode: z.enum(['team', 'individual']).default('team'),
  questions: z.array(QuestionSchema).min(1),
})

const normalize = (name: string) => name.trim().toLocaleLowerCase('es')

// data-model.md › Game
export const GameSchema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    id: nonEmpty,
    title: nonEmpty,
    rows: z.array(positiveInt).min(1),
    categories: z.array(CategorySchema).min(1),
    teams: z.array(TeamSchema).min(1),
    settings: SettingsSchema,
  })
  .superRefine((game, ctx) => {
    checkUnique(
      game.rows,
      String,
      ctx,
      (i) => ['rows', i],
      (v) => `El valor ${v} está repetido`,
    )
    checkUnique(
      game.categories,
      (c) => c.id,
      ctx,
      (i) => ['categories', i, 'id'],
      (c) => `El identificador «${c.id}» está repetido`,
    )
    checkUnique(
      game.categories,
      (c) => normalize(c.name),
      ctx,
      (i) => ['categories', i, 'name'],
      (c) => `El nombre «${c.name}» está repetido`,
    )
    checkUnique(
      game.teams,
      (t) => t.id,
      ctx,
      (i) => ['teams', i, 'id'],
      (t) => `El identificador «${t.id}» está repetido`,
    )
    checkUnique(
      game.teams,
      (t) => normalize(t.name),
      ctx,
      (i) => ['teams', i, 'name'],
      (t) => `El nombre «${t.name}» está repetido`,
    )
    game.categories.forEach((c, i) => checkQuestionPoints(c, ctx, ['categories', i], game.rows))
  })

export type Settings = z.infer<typeof SettingsSchema>
export type Category = z.infer<typeof CategorySchema>
export type Game = z.infer<typeof GameSchema>
