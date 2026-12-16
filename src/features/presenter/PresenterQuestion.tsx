import { getResponder, getQuestion, type Game, type GameState } from '../../domain'
import type { MediaCommand, PlaybackView } from '../../media/playback'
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
}: Props) {
  const active = state.active!
  const category = game.categories.find((c) => c.id === active.categoryId)!
  const question = getQuestion(game, active.categoryId, active.value)!
  const responder = getResponder(state)
  const team = game.teams.find((t) => t.id === responder?.teamId)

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
      {team && (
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
          ) : undefined
        }
      />
      <div className="presenter__answer">
        <h3>Respuesta (privada)</h3>
        {question.type === 'challenge' && <p>Secreto: {question.secret}</p>}
        {question.type === 'choice' && (
          <p>Opción correcta: {question.options[question.correctIndex]}</p>
        )}
        {question.answer ? (
          <p>{question.answer}</p>
        ) : (
          question.type !== 'challenge' &&
          question.type !== 'choice' && <p>Sin respuesta definida</p>
        )}
        <p role="status" className="presenter__visibility">
          {revealed ? 'Respuesta mostrada al público' : 'Respuesta oculta al público'}
        </p>
      </div>
    </section>
  )
}
