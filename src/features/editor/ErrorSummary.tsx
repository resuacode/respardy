import type { ValidationError } from '../../domain'
import { anchorFor, fieldId } from './errorAnchors'

export function ErrorSummary({ errors }: { errors: ValidationError[] }) {
  const focusField = (e: ValidationError) => {
    const el = document.getElementById(fieldId(anchorFor(e.path)))
    el?.scrollIntoView?.({ block: 'center' })
    el?.focus()
  }
  return (
    <section aria-label="Resumen de errores" className="error-summary">
      {errors.length === 0 ? (
        <p className="valid">La partida es válida</p>
      ) : (
        <>
          <p>
            {errors.length} {errors.length === 1 ? 'error' : 'errores'} que corregir antes de jugar
          </p>
          <ul>
            {errors.map((e, i) => (
              <li key={i}>
                <button type="button" className="link" onClick={() => focusField(e)}>
                  {e.location}: {e.message}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
