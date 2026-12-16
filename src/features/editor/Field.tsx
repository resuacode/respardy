import type { ReactNode } from 'react'
import { controlProps, type ControlProps, type ErrorMap, type Path } from './fieldUtils'

/** Errores del dominio de un campo o bloque, en texto (no solo color). */
export function FieldErrors({ id, errors }: { id: string; errors: ErrorMap }) {
  const list = errors.get(id) ?? []
  if (list.length === 0) return null
  return (
    <p id={`${id}-error`} className="field-error">
      {list.map((e) => `Error: ${e.message}`).join(' ')}
    </p>
  )
}

interface FieldProps {
  path: Path
  label: string
  errors: ErrorMap
  /** Etiqueta detrás del control (casillas). */
  inline?: boolean
  children: (props: ControlProps) => ReactNode
}

export function Field({ path, label, errors, inline, children }: FieldProps) {
  const props = controlProps(path, errors)
  const text = <label htmlFor={props.id}>{label}</label>
  return (
    <div className={inline ? 'field field--inline' : 'field'}>
      {!inline && text}
      {children(props)}
      {inline && text}
      <FieldErrors id={props.id} errors={errors} />
    </div>
  )
}
