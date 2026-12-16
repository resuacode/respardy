import type { Game, QuestionType } from '../../domain'
import { setQuestionType, updateQuestion } from './draftOps'
import { Field, FieldErrors } from './Field'
import { controlProps, toOptional, type ErrorMap } from './fieldUtils'
import { MediaFields } from './MediaFields'
import { OptionsEditor } from './OptionsEditor'

const TYPES: [QuestionType, string][] = [
  ['open', 'Abierta'],
  ['choice', 'Opciones'],
  ['audio', 'Audio'],
  ['video', 'Vídeo'],
  ['image', 'Imagen'],
  ['challenge', 'Reto'],
]

const CHALLENGES = [
  ['imitation', 'Imitación'],
  ['drawing', 'Dibujo'],
  ['mime', 'Mímica'],
]

interface Props {
  game: Game
  ci: number
  qi: number
  onChange: (g: Game) => void
  errors: ErrorMap
}

export function QuestionEditor({ game, ci, qi, onChange, errors }: Props) {
  const q = game.categories[ci].questions[qi]
  const base = ['categories', ci, 'questions', qi]
  const block = controlProps(base, errors)
  const set = (patch: Record<string, unknown>) => onChange(updateQuestion(game, ci, qi, patch))
  return (
    <fieldset
      id={block.id}
      tabIndex={-1}
      aria-describedby={block['aria-describedby']}
      className="question"
    >
      <legend>Pregunta de {q.points}</legend>
      <FieldErrors id={block.id} errors={errors} />
      <Field path={[...base, 'type']} label="Tipo" errors={errors}>
        {(p) => (
          <select
            {...p}
            value={q.type}
            onChange={(e) =>
              onChange(setQuestionType(game, ci, qi, e.target.value as QuestionType))
            }
          >
            {TYPES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        )}
      </Field>
      {q.type === 'challenge' && (
        <Field path={[...base, 'kind']} label="Tipo de reto" errors={errors}>
          {(p) => (
            <select {...p} value={q.kind} onChange={(e) => set({ kind: e.target.value })}>
              {CHALLENGES.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </Field>
      )}
      <Field path={[...base, 'prompt']} label="Enunciado" errors={errors}>
        {(p) => (
          <textarea
            {...p}
            rows={2}
            value={q.prompt}
            onChange={(e) => set({ prompt: e.target.value })}
          />
        )}
      </Field>
      {q.type === 'challenge' && (
        <Field path={[...base, 'secret']} label="Secreto" errors={errors}>
          {(p) => (
            <input
              {...p}
              type="text"
              value={q.secret}
              onChange={(e) => set({ secret: e.target.value })}
            />
          )}
        </Field>
      )}
      {q.type === 'image' && (
        <Field path={[...base, 'src']} label="Archivo o URL de la imagen" errors={errors}>
          {(p) => (
            <input
              {...p}
              type="text"
              value={q.src}
              onChange={(e) => set({ src: e.target.value })}
            />
          )}
        </Field>
      )}
      <MediaFields key={q.type} game={game} ci={ci} qi={qi} onChange={onChange} errors={errors} />
      <OptionsEditor game={game} ci={ci} qi={qi} onChange={onChange} errors={errors} />
      <Field path={[...base, 'answer']} label="Respuesta" errors={errors}>
        {(p) => (
          <input
            {...p}
            type="text"
            value={q.answer ?? ''}
            onChange={(e) => set({ answer: e.target.value === '' ? undefined : e.target.value })}
          />
        )}
      </Field>
      <Field path={[...base, 'timeLimit']} label="Tiempo (s)" errors={errors}>
        {(p) => (
          <input
            {...p}
            type="number"
            value={q.timeLimit ?? ''}
            onChange={(e) => set({ timeLimit: toOptional(e.target.value) })}
          />
        )}
      </Field>
    </fieldset>
  )
}
