import { useEffect, useRef } from 'react'
import type { Bank } from '../../domain'
import { typeLabel } from './typeLabel'

interface Props {
  bank: Bank
  /** Claves `categoría:pregunta` marcadas. */
  selected: Set<string>
  onChange: (next: Set<string>) => void
}

const selectionKey = (category: number, question: number) => `${category}:${question}`

function CategoryAll({
  checked,
  indeterminate,
  onChange,
}: {
  checked: boolean
  indeterminate: boolean
  onChange: () => void
}) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate
  }, [indeterminate])
  return (
    <label className="bank__all">
      <input ref={ref} type="checkbox" checked={checked} onChange={onChange} /> Seleccionar toda la
      categoría
    </label>
  )
}

/**
 * Categorías y preguntas de un banco con casillas. Solo muestra valor, tipo y enunciado:
 * nunca respuestas, opciones ni secretos (spec FR-002).
 */
export function BankDetail({ bank, selected, onChange }: Props) {
  const toggle = (keys: string[], on: boolean) => {
    const next = new Set(selected)
    for (const k of keys) {
      if (on) next.add(k)
      else next.delete(k)
    }
    onChange(next)
  }

  return (
    <div className="bank__detail">
      {bank.categories.map((category, ci) => {
        const keys = category.questions.map((_, qi) => selectionKey(ci, qi))
        const count = keys.filter((k) => selected.has(k)).length
        return (
          <fieldset key={category.id + ci} className="bank__category">
            <legend>{category.name}</legend>
            <CategoryAll
              checked={count === keys.length}
              indeterminate={count > 0 && count < keys.length}
              onChange={() => toggle(keys, count !== keys.length)}
            />
            <ul>
              {category.questions.map((q, qi) => (
                <li key={qi}>
                  <label>
                    <input
                      type="checkbox"
                      checked={selected.has(keys[qi])}
                      onChange={(e) => toggle([keys[qi]], e.target.checked)}
                    />{' '}
                    {q.points} · {typeLabel(q)}: {q.prompt}
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        )
      })}
    </div>
  )
}
