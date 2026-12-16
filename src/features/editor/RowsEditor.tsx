import { addRow, removeRow, setRowValue } from './draftOps'
import { Field, FieldErrors } from './Field'
import { controlProps, toInt } from './fieldUtils'
import type { SectionProps } from './types'

export function RowsEditor({ game, onChange, errors, ask }: SectionProps) {
  const block = controlProps(['rows'], errors)
  const hasContent = (i: number) =>
    game.categories.some((c) => {
      const q = c.questions[i]
      return q !== undefined && q.prompt.trim() !== ''
    })
  return (
    <fieldset id={block.id} tabIndex={-1} aria-describedby={block['aria-describedby']}>
      <legend>Valores de fila</legend>
      <FieldErrors id={block.id} errors={errors} />
      {game.rows.map((value, i) => (
        <div key={i} className="row">
          <Field path={['rows', i]} label={`Valor de la fila ${i + 1}`} errors={errors}>
            {(p) => (
              <input
                {...p}
                type="number"
                value={value}
                onChange={(e) => onChange(setRowValue(game, i, toInt(e.target.value)))}
              />
            )}
          </Field>
          <button
            type="button"
            aria-label={`Quitar fila ${i + 1}`}
            disabled={game.rows.length <= 1}
            onClick={() => {
              const remove = () => onChange(removeRow(game, i))
              if (hasContent(i)) {
                ask({
                  title: `¿Quitar la fila ${i + 1} (${value})? Se borrarán sus preguntas`,
                  confirmLabel: 'Quitar fila',
                  onConfirm: remove,
                })
              } else remove()
            }}
          >
            Quitar
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange(addRow(game))}>
        Añadir fila
      </button>
    </fieldset>
  )
}
