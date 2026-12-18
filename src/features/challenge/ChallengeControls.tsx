import { useEffect, useRef } from 'react'
import type { ChallengeCommand, ChallengePhase, ChallengeView } from '../../challenge/challenge'

interface Props {
  view: ChallengeView
  /** Miembros entre los que se puede elegir quién actúa (vacío si no procede). */
  members: string[]
  /** Desactiva todo (p. ej. presentador desconectado). */
  disabled?: boolean
  onCommand: (command: ChallengeCommand) => void
}

const PHASE_TEXT: Record<ChallengePhase, string> = {
  preparation: 'Preparación',
  running: 'En marcha',
  judging: 'Juicio',
}

/** Fase y controles del reto; los usan la pantalla de juego y el presentador. */
export function ChallengeControls({ view, members, disabled = false, onCommand }: Props) {
  const { phase, actor } = view
  const root = useRef<HTMLDivElement>(null)
  // Al pasar al juicio desaparece el botón que tenía el foco: se deja en este bloque
  useEffect(() => {
    if (
      phase === 'judging' &&
      (!document.activeElement || document.activeElement === document.body)
    )
      root.current?.focus()
  }, [phase])
  return (
    <div className="challenge__controls" ref={root} tabIndex={-1}>
      <p role="status" className="challenge__phase">
        {PHASE_TEXT[phase]}
      </p>
      {phase === 'preparation' && members.length > 0 && (
        <label className="challenge__actor">
          Quién actúa
          <select
            value={actor ?? ''}
            disabled={disabled}
            onChange={(e) => onCommand({ command: 'actor', actor: e.target.value || null })}
          >
            <option value="">Sin indicar</option>
            {members.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
      )}
      {phase !== 'judging' && (
        // Un solo botón para las dos fases: así el foco del teclado no se pierde al empezar
        <button
          type="button"
          disabled={disabled}
          onClick={() => onCommand({ command: phase === 'preparation' ? 'start' : 'finish' })}
        >
          {phase === 'preparation' ? 'Empezar' : 'Terminar ya'}
        </button>
      )}
    </div>
  )
}
