import type { ValidationError } from '../../domain'
import { fieldId } from './errorAnchors'

export type ErrorMap = Map<string, ValidationError[]>
export type Path = (string | number)[]

export interface ControlProps {
  id: string
  'aria-invalid'?: true
  'aria-describedby'?: string
}

/** Atributos de accesibilidad de un campo según los errores de su ancla. */
export function controlProps(path: Path, errors: ErrorMap): ControlProps {
  const id = fieldId(path)
  const has = (errors.get(id)?.length ?? 0) > 0
  return {
    id,
    ...(has ? { 'aria-invalid': true as const, 'aria-describedby': `${id}-error` } : {}),
  }
}

export const toInt = (v: string): number => (v === '' ? 0 : Number(v))
export const toOptional = (v: string): number | undefined => (v === '' ? undefined : Number(v))
