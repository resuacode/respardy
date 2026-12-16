import { useEffect, useRef } from 'react'
import {
  getQuestion,
  getResponder,
  getStealCandidates,
  type Action,
  type Game,
  type GameState,
} from '../../domain'
import { MediaStage } from '../media/MediaStage'
import { QuestionBody } from './QuestionBody'
import { Timer } from './Timer'

interface Props {
  game: Game
  state: GameState
  onAction: (action: Action) => boolean
  /** La solución se muestra al público (estado compartido con el presentador). */
  revealed: boolean
  onReveal: () => void
  onTick?: (left: number, total: number) => void
}

export function QuestionModal({ game, state, onAction, revealed, onReveal, onTick }: Props) {
  const active = state.active
  if (!active) return null
  return (
    <ModalContent
      key={`${active.categoryId}:${active.value}`}
      game={game}
      state={state}
      onAction={onAction}
      revealed={revealed}
      onReveal={onReveal}
      onTick={onTick}
    />
  )
}

function ModalContent({ game, state, onAction, revealed, onReveal, onTick }: Props) {
  const active = state.active!
  const ref = useRef<HTMLDivElement>(null)
  const category = game.categories.find((c) => c.id === active.categoryId)!
  const question = getQuestion(game, active.categoryId, active.value)!

  useEffect(() => ref.current?.focus(), [])

  const responder = getResponder(state)
  const responderTeam = game.teams.find((t) => t.id === responder?.teamId)
  const candidates = getStealCandidates(game, state)

  return (
    <div className="modal-backdrop">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={`Pregunta de ${category.name} por ${active.value}`}
        tabIndex={-1}
        className="modal"
      >
        <Timer
          seconds={question.timeLimit ?? game.settings.timerDefault}
          resetKey={`${active.categoryId}:${active.value}`}
          onTick={onTick}
        />
        {responder && responderTeam && (
          <div className="modal__responder">
            {responder.member ? (
              <>
                <p>{responderTeam.name}</p>
                <p>Responde: {responder.member}</p>
              </>
            ) : (
              <p>Responde: {responderTeam.name}</p>
            )}
          </div>
        )}
        <QuestionBody
          question={question}
          revealed={revealed}
          media={
            question.type === 'audio' || question.type === 'video' || question.type === 'image' ? (
              <MediaStage question={question} />
            ) : undefined
          }
        />
        {active.awaitingSteal && (
          <div role="group" aria-label="Equipo que roba" className="modal__steal">
            {candidates.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onAction({ type: 'steal', teamId: id })}
              >
                {game.teams.find((t) => t.id === id)!.name}
              </button>
            ))}
          </div>
        )}
        <div className="modal__actions">
          <button type="button" onClick={onReveal}>
            Revelar respuesta
          </button>
          {!active.awaitingSteal && (
            <>
              <button type="button" onClick={() => onAction({ type: 'markCorrect' })}>
                Acierto
              </button>
              <button type="button" onClick={() => onAction({ type: 'markWrong' })}>
                Fallo
              </button>
            </>
          )}
          <button type="button" onClick={() => onAction({ type: 'skip' })}>
            Saltar
          </button>
        </div>
      </div>
    </div>
  )
}
