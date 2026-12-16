import { addCategory, removeCategory, updateCategory } from './draftOps'
import { Field, FieldErrors } from './Field'
import { controlProps } from './fieldUtils'
import { QuestionEditor } from './QuestionEditor'
import type { SectionProps } from './types'

export function CategoriesEditor({ game, onChange, errors, ask }: SectionProps) {
  const section = controlProps(['categories'], errors)
  return (
    <section id={section.id} tabIndex={-1} aria-label="Categorías">
      <h2>Categorías</h2>
      <FieldErrors id={section.id} errors={errors} />
      {game.categories.map((cat, ci) => {
        const block = controlProps(['categories', ci], errors)
        const questions = controlProps(['categories', ci, 'questions'], errors)
        return (
          <fieldset
            key={ci}
            id={block.id}
            tabIndex={-1}
            aria-describedby={block['aria-describedby']}
            className="category"
          >
            <legend>Categoría {ci + 1}</legend>
            <FieldErrors id={block.id} errors={errors} />
            <Field path={['categories', ci, 'name']} label="Nombre" errors={errors}>
              {(p) => (
                <input
                  {...p}
                  type="text"
                  value={cat.name}
                  onChange={(e) => onChange(updateCategory(game, ci, { name: e.target.value }))}
                />
              )}
            </Field>
            <Field path={['categories', ci, 'mode']} label="Modo" errors={errors}>
              {(p) => (
                <select
                  {...p}
                  value={cat.mode}
                  onChange={(e) =>
                    onChange(
                      updateCategory(game, ci, { mode: e.target.value as 'team' | 'individual' }),
                    )
                  }
                >
                  <option value="team">Equipo</option>
                  <option value="individual">Individual</option>
                </select>
              )}
            </Field>
            <div id={questions.id} tabIndex={-1} aria-describedby={questions['aria-describedby']}>
              <FieldErrors id={questions.id} errors={errors} />
              {cat.questions.map((_, qi) => (
                <QuestionEditor
                  key={qi}
                  game={game}
                  ci={ci}
                  qi={qi}
                  onChange={onChange}
                  errors={errors}
                />
              ))}
            </div>
            <button
              type="button"
              disabled={game.categories.length <= 1}
              aria-label={`Quitar categoría ${ci + 1}`}
              onClick={() =>
                ask({
                  title: `¿Quitar la categoría «${cat.name}»?`,
                  confirmLabel: 'Quitar categoría',
                  onConfirm: () => onChange(removeCategory(game, ci)),
                })
              }
            >
              Quitar categoría
            </button>
          </fieldset>
        )
      })}
      <button type="button" onClick={() => onChange(addCategory(game))}>
        Añadir categoría
      </button>
    </section>
  )
}
