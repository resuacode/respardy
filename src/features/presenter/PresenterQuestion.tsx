import { useState } from 'react'
import { getResponder, getQuestion, type Game, type GameState, type Question } from '../../domain'
import type { MediaCommand, PlaybackView } from '../../media/playback'
import {
  INITIAL_CHALLENGE,
  type ChallengeCommand,
  type ChallengeView,
} from '../../challenge/challenge'
import { getChallengeWho } from '../challenge/actor'
import { ChallengeControls } from '../challenge/ChallengeControls'
import { MediaControls } from '../media/MediaControls'
import { QuestionBody } from '../play/QuestionBody'
import { TimerView } from '../play/Timer'

interface Props {
  game: Game
  state: GameState
  revealed: boolean
  /** Tiempo restante publicado por la pantalla de juego. */
  timeLeft: number | null
  /** Estado de reproducción publicado por la pantalla de juego. */
  playback: PlaybackView | null
  onMediaCommand: (command: MediaCommand, fromStep?: number) => void
  /** Estado del reto publicado por la pantalla de juego (null si no es un reto). */
  challenge: ChallengeView | null
  onChallengeCommand: (command: ChallengeCommand) => void
}

const IDLE: PlaybackView = { status: 'idle', step: 0, blocked: false, error: null }

/** Pregunta abierta con su solución, solo para el presentador. */
export function PresenterQuestion({
  game,
  state,
  revealed,
  timeLeft,
  playback,
  onMediaCommand,
  challenge,
  onChallengeCommand,
}: Props) {
  const active = state.active!
  const category = game.categories.find((c) => c.id === active.categoryId)!
  const question = getQuestion(game, active.categoryId, active.value)!
  const responder = getResponder(state)
  const team = game.teams.find((t) => t.id === responder?.teamId)
  const challengeView = question.type === 'challenge' ? (challenge ?? INITIAL_CHALLENGE) : null
  const who = challengeView ? getChallengeWho(game, state, challengeView) : null

  return (
    <section
      role="region"
      aria-label="Pregunta abierta"
      className="presenter__question"
      key={`${active.categoryId}:${active.value}`}
    >
      <h2>
        {category.name} · {active.value}
      </h2>
      {who?.text && <p className="presenter__responder">Actúa: {who.text}</p>}
      {!challengeView && team && (
        <p className="presenter__responder">
          {responder?.member
            ? `Responde: ${responder.member} (${team.name})`
            : `Responde: ${team.name}`}
        </p>
      )}
      {timeLeft !== null && <TimerView left={timeLeft} />}
      <QuestionBody
        question={question}
        revealed={false}
        showCorrect
        media={
          question.type === 'audio' || question.type === 'video' || question.type === 'image' ? (
            <MediaControls
              kind={question.type}
              playback={playback ?? IDLE}
              stepCount={question.type === 'audio' ? (question.revealSteps?.length ?? 0) : 0}
              onCommand={onMediaCommand}
            />
          ) : challengeView && who ? (
            <ChallengeControls
              view={challengeView}
              members={who.members}
              onCommand={onChallengeCommand}
            />
          ) : undefined
        }
      />
      <PrivateAnswer question={question} revealed={revealed} />
    </section>
  )
}

/** Respuesta privada. En un reto, el secreto se oculta hasta pulsar «Ver secreto» (estado local). */
function PrivateAnswer({ question, revealed }: { question: Question; revealed: boolean }) {
  const [secretVisible, setSecretVisible] = useState(false)
  const hidden = question.type === 'challenge' && !secretVisible
  return (
    <div className="presenter__answer">
      <h3>Respuesta (privada)</h3>
      {question.type === 'challenge' && (
        <>
          {hidden ? (
            <>
              <p role="note">Asegúrate de que esta ventana no se proyecta.</p>
              <button type="button" onClick={() => setSecretVisible(true)}>
                Ver secreto
              </button>
            </>
          ) : (
            <>
              <p>Secreto: {question.secret}</p>
              <button type="button" onClick={() => setSecretVisible(false)}>
                Ocultar secreto
              </button>
            </>
          )}
        </>
      )}
      {question.type === 'choice' && (
        <p>Opción correcta: {question.options[question.correctIndex]}</p>
      )}
      {!hidden && question.answer && <p>{question.answer}</p>}
      {!question.answer && question.type !== 'challenge' && question.type !== 'choice' && (
        <p>Sin respuesta definida</p>
      )}
      <p role="status" className="presenter__visibility">
        {revealed ? 'Respuesta mostrada al público' : 'Respuesta oculta al público'}
      </p>
    </div>
  )
}
