import { useState } from 'react'
import type { Game } from '../../domain'
import { setMediaKind, updateQuestion } from './draftOps'
import { Field, FieldErrors } from './Field'
import { controlProps, toOptional, type ErrorMap } from './fieldUtils'

interface Props {
  game: Game
  ci: number
  qi: number
  onChange: (g: Game) => void
  errors: ErrorMap
}

const parseSteps = (text: string): number[] =>
  text
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s !== '')
    .map(Number)
    .filter((n) => !Number.isNaN(n))

/** Origen del medio, inicio y fin (audio y vídeo) y pasos de revelado (audio). Solo edición. */
export function MediaFields({ game, ci, qi, onChange, errors }: Props) {
  const q = game.categories[ci].questions[qi]
  const [stepsText, setStepsText] = useState(() =>
    q.type === 'audio' ? (q.revealSteps ?? []).join(', ') : '',
  )
  if (q.type !== 'audio' && q.type !== 'video') return null
  const base = ['categories', ci, 'questions', qi]
  const media = [...base, 'media']
  const block = controlProps(media, errors)
  const setMedia = (patch: Record<string, unknown>) => {
    const next = { ...q.media, ...patch }
    for (const key of Object.keys(next) as (keyof typeof next)[]) {
      if (next[key] === undefined) delete next[key]
    }
    onChange(updateQuestion(game, ci, qi, { media: next }))
  }
  return (
    <div id={block.id} tabIndex={-1} aria-describedby={block['aria-describedby']} className="media">
      <Field path={[...media, 'kind']} label="Origen" errors={errors}>
        {(p) => (
          <select
            {...p}
            value={q.media.kind}
            onChange={(e) =>
              onChange(setMediaKind(game, ci, qi, e.target.value as 'youtube' | 'file'))
            }
          >
            <option value="youtube">YouTube</option>
            <option value="file">Archivo o URL</option>
          </select>
        )}
      </Field>
      {q.media.kind === 'youtube' ? (
        <Field path={[...media, 'videoId']} label="ID de vídeo de YouTube" errors={errors}>
          {(p) => (
            <input
              {...p}
              type="text"
              value={q.media.kind === 'youtube' ? q.media.videoId : ''}
              onChange={(e) => setMedia({ videoId: e.target.value })}
            />
          )}
        </Field>
      ) : (
        <Field path={[...media, 'src']} label="Archivo o URL" errors={errors}>
          {(p) => (
            <input
              {...p}
              type="text"
              value={q.media.kind === 'file' ? q.media.src : ''}
              onChange={(e) => setMedia({ src: e.target.value })}
            />
          )}
        </Field>
      )}
      <Field path={[...media, 'start']} label="Inicio (s)" errors={errors}>
        {(p) => (
          <input
            {...p}
            type="number"
            value={q.media.start ?? ''}
            onChange={(e) => setMedia({ start: toOptional(e.target.value) })}
          />
        )}
      </Field>
      <Field path={[...media, 'end']} label="Fin (s)" errors={errors}>
        {(p) => (
          <input
            {...p}
            type="number"
            value={q.media.end ?? ''}
            onChange={(e) => setMedia({ end: toOptional(e.target.value) })}
          />
        )}
      </Field>
      {q.type === 'audio' && (
        <Field
          path={[...base, 'revealSteps']}
          label="Pasos de revelado (s, separados por comas)"
          errors={errors}
        >
          {(p) => (
            <input
              {...p}
              type="text"
              value={stepsText}
              onChange={(e) => {
                setStepsText(e.target.value)
                const steps = parseSteps(e.target.value)
                onChange(
                  updateQuestion(game, ci, qi, {
                    revealSteps: steps.length > 0 ? steps : undefined,
                  }),
                )
              }}
            />
          )}
        </Field>
      )}
      <FieldErrors id={block.id} errors={errors} />
    </div>
  )
}
