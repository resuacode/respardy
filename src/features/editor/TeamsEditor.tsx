import { addMember, addTeam, moveMember, removeMember, removeTeam, updateTeam } from './draftOps'
import { Field, FieldErrors } from './Field'
import { controlProps } from './fieldUtils'
import type { SectionProps } from './types'

const hex6 = /^#[0-9a-fA-F]{6}$/

export function TeamsEditor({ game, onChange, errors, ask }: SectionProps) {
  const section = controlProps(['teams'], errors)
  return (
    <fieldset id={section.id} tabIndex={-1} aria-describedby={section['aria-describedby']}>
      <legend>Equipos</legend>
      <FieldErrors id={section.id} errors={errors} />
      {game.teams.map((team, i) => {
        const block = controlProps(['teams', i], errors)
        return (
          <fieldset
            key={i}
            id={block.id}
            tabIndex={-1}
            aria-describedby={block['aria-describedby']}
            className="team"
          >
            <legend>Equipo {i + 1}</legend>
            <FieldErrors id={block.id} errors={errors} />
            <Field path={['teams', i, 'name']} label="Nombre" errors={errors}>
              {(p) => (
                <input
                  {...p}
                  type="text"
                  value={team.name}
                  onChange={(e) => onChange(updateTeam(game, i, { name: e.target.value }))}
                />
              )}
            </Field>
            <Field path={['teams', i, 'color']} label="Color" errors={errors}>
              {(p) => (
                <span className="color">
                  <input
                    {...p}
                    type="text"
                    value={team.color}
                    onChange={(e) => onChange(updateTeam(game, i, { color: e.target.value }))}
                  />
                  <input
                    type="color"
                    aria-label="Elegir color"
                    value={hex6.test(team.color) ? team.color : '#000000'}
                    onChange={(e) => onChange(updateTeam(game, i, { color: e.target.value }))}
                  />
                </span>
              )}
            </Field>
            <MembersEditor {...{ game, onChange, errors, ask }} team={i} />
            <button
              type="button"
              disabled={game.teams.length <= 1}
              aria-label={`Quitar equipo ${i + 1}`}
              onClick={() =>
                ask({
                  title: `¿Quitar el equipo «${team.name}»?`,
                  confirmLabel: 'Quitar equipo',
                  onConfirm: () => onChange(removeTeam(game, i)),
                })
              }
            >
              Quitar equipo
            </button>
          </fieldset>
        )
      })}
      <button type="button" onClick={() => onChange(addTeam(game))}>
        Añadir equipo
      </button>
    </fieldset>
  )
}

function MembersEditor({ game, onChange, errors, team }: SectionProps & { team: number }) {
  const members = game.teams[team].members ?? []
  const anchor = controlProps(['teams', team, 'members'], errors)
  return (
    <div id={anchor.id} tabIndex={-1} aria-describedby={anchor['aria-describedby']}>
      {members.map((m, k) => (
        <div key={k} className="member">
          <Field path={['teams', team, 'members', k]} label={`Miembro ${k + 1}`} errors={errors}>
            {(p) => (
              <input
                {...p}
                type="text"
                value={m}
                onChange={(e) =>
                  onChange(
                    updateTeam(game, team, {
                      members: members.map((x, j) => (j === k ? e.target.value : x)),
                    }),
                  )
                }
              />
            )}
          </Field>
          <button
            type="button"
            aria-label={`Subir miembro ${k + 1}`}
            disabled={k === 0}
            onClick={() => onChange(moveMember(game, team, k, -1))}
          >
            ↑
          </button>
          <button
            type="button"
            aria-label={`Bajar miembro ${k + 1}`}
            disabled={k === members.length - 1}
            onClick={() => onChange(moveMember(game, team, k, 1))}
          >
            ↓
          </button>
          <button
            type="button"
            aria-label={`Quitar miembro ${k + 1}`}
            onClick={() => onChange(removeMember(game, team, k))}
          >
            Quitar
          </button>
        </div>
      ))}
      <FieldErrors id={anchor.id} errors={errors} />
      <button type="button" onClick={() => onChange(addMember(game, team))}>
        Añadir miembro
      </button>
    </div>
  )
}
