import { z } from 'zod'

/** Texto obligatorio: no vacío tras recortar espacios. */
export const nonEmpty = z.string().trim().min(1)
export const positiveInt = z.number().int().positive()
