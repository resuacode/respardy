import type { Game } from '../../domain'
import { addOption, removeOption, setCorrect, updateQuestion } from './draftOps'
import { Field, FieldErrors } from './Field'
import { controlProps, type ErrorMap } from './fieldUtils'

interface Props {
  game: Game
  ci: number
  qi: number
  onChange: (g: Game) => void
  errors: ErrorMap
}

export function OptionsEditor({ game, ci, qi, onChange, errors }: Props) {
  const q = game.categories[ci].questions[qi]
  if (q.type !== 'choice') return null
  const base = ['categories', ci, 'questions', qi]
  const group = controlProps([...base, 'options'], errors)
  const correct = controlProps([...base, 'correctIndex'], errors)
  return (
    <div role="group" aria-label="Opciones" {...group} tabIndex={-1} className="options">
      {q.options.map((opt, k) => (
        <div key={k} className="options__row">
          <Field path={[...base, 'options', k]} label={`Opción ${k + 1}`} errors={errors}>
            {(p) => (
              <input
                {...p}
                type="text"
                value={opt}
                onChange={(e) =>
                  onChange(
                    updateQuestion(game, ci, qi, {
                      options: q.options.map((o, i) => (i === k ? e.target.value : o)),
                    }),
                  )
                }
              />
            )}
          </Field>
          <label className="radio">
            <input
              type="radio"
              name={`correct-${ci}-${qi}`}
              aria-label={`Correcta: opción ${k + 1}`}
              checked={q.correctIndex === k}
              onChange={() => onChange(setCorrect(game, ci, qi, k))}
            />
            Correcta
          </label>
          <button
            type="button"
            aria-label={`Quitar opción ${k + 1}`}
            disabled={q.options.length <= 2}
            onClick={() => onChange(removeOption(game, ci, qi, k))}
          >
            Quitar
          </button>
        </div>
      ))}
      <button
        type="button"
        disabled={q.options.length >= 6}
        onClick={() => onChange(addOption(game, ci, qi))}
      >
        Añadir opción
      </button>
      <FieldErrors id={group.id} errors={errors} />
      <FieldErrors id={correct.id} errors={errors} />
    </div>
  )
}
