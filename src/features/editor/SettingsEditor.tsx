import { setSetting } from './draftOps'
import { Field, FieldErrors } from './Field'
import { controlProps, toInt } from './fieldUtils'
import type { SectionProps } from './types'

export function SettingsEditor({ game, onChange, errors }: SectionProps) {
  const block = controlProps(['settings'], errors)
  const s = game.settings
  return (
    <fieldset id={block.id} tabIndex={-1} aria-describedby={block['aria-describedby']}>
      <legend>Ajustes</legend>
      <FieldErrors id={block.id} errors={errors} />
      <Field path={['settings', 'penalizeWrong']} label="Penalizar fallos" errors={errors} inline>
        {(p) => (
          <input
            {...p}
            type="checkbox"
            checked={s.penalizeWrong}
            onChange={(e) => onChange(setSetting(game, 'penalizeWrong', e.target.checked))}
          />
        )}
      </Field>
      <Field path={['settings', 'allowSteal']} label="Permitir robo" errors={errors} inline>
        {(p) => (
          <input
            {...p}
            type="checkbox"
            checked={s.allowSteal}
            onChange={(e) => onChange(setSetting(game, 'allowSteal', e.target.checked))}
          />
        )}
      </Field>
      <Field path={['settings', 'timerDefault']} label="Tiempo por defecto (s)" errors={errors}>
        {(p) => (
          <input
            {...p}
            type="number"
            value={s.timerDefault}
            onChange={(e) => onChange(setSetting(game, 'timerDefault', toInt(e.target.value)))}
          />
        )}
      </Field>
    </fieldset>
  )
}
