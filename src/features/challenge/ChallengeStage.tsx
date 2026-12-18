import type { Question } from '../../domain'
import type { ChallengeCommand, ChallengeView } from '../../challenge/challenge'
import { ChallengeControls } from './ChallengeControls'
import { Whiteboard } from './Whiteboard'
import { KINDS } from './kinds'
import './challenge.css'

type ChallengeQuestion = Extract<Question, { type: 'challenge' }>

interface Props {
  question: ChallengeQuestion
  view: ChallengeView
  /** Quién actúa (texto), si se conoce. */
  who: string | null
  members: string[]
  revealed: boolean
  onCommand: (command: ChallengeCommand) => void
}

/** Parte proyectada del reto: tipo, regla, quién actúa, fase y controles. Nunca pinta el secreto. */
export function ChallengeStage({ question, view, who, members, onCommand }: Props) {
  const { label, rule } = KINDS[question.kind]
  return (
    <section role="region" aria-label="Reto" className="challenge">
      <p className="challenge__kind">
        <strong>{label}</strong>: {rule}
      </p>
      {who && <p className="challenge__who">Actúa: {who}</p>}
      <ChallengeControls view={view} members={members} onCommand={onCommand} />
      {question.kind === 'drawing' && <Whiteboard active={view.phase === 'running'} />}
      <p role="note" className="challenge__note">
        El secreto solo se ve en la ventana del presentador. Ábrela con «Abrir ventana del
        presentador».
      </p>
    </section>
  )
}
