import type { z } from 'zod'
import { err, ok, type Result } from '../result'
import { BankSchema, type Bank } from './bank'
import { GameSchema, SCHEMA_VERSION, type Game } from './game'
import { formatIssues, type ValidationError } from './messages'

export type { ValidationError } from './messages'

/** Comprobación previa (research R3): evita cascadas de errores si el documento no es de la versión 1. */
function precheck(input: unknown, rootLabel: string): ValidationError[] | null {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    return [{ location: rootLabel, message: 'Debe ser un objeto JSON', path: [] }]
  }
  const version = (input as Record<string, unknown>).schemaVersion
  if (version === SCHEMA_VERSION) return null
  const message =
    version === undefined
      ? `Falta la versión de esquema (se esperaba ${SCHEMA_VERSION})`
      : `Versión de esquema no soportada: ${JSON.stringify(version)} (se esperaba ${SCHEMA_VERSION})`
  return [{ location: 'Versión de esquema', message, path: ['schemaVersion'] }]
}

function validateWith<T>(
  schema: z.ZodType<T>,
  input: unknown,
  rootLabel: string,
): Result<T, ValidationError[]> {
  const pre = precheck(input, rootLabel)
  if (pre) return err(pre)
  const parsed = schema.safeParse(input)
  return parsed.success ? ok(parsed.data) : err(formatIssues(parsed.error.issues, input, rootLabel))
}

/** Valida una partida y devuelve la partida normalizada o todos los errores (FR-007). */
export const validateGame = (input: unknown): Result<Game, ValidationError[]> =>
  validateWith(GameSchema, input, 'Partida')

/** Valida un banco de preguntas (FR-010). */
export const validateBank = (input: unknown): Result<Bank, ValidationError[]> =>
  validateWith(BankSchema, input, 'Banco')
