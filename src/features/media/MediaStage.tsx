import { useRef } from 'react'
import type { Question } from '../../domain'
import { fileUrl, type AvQuestion } from '../../media/clip'
import { ERROR_FILE } from '../../media/engine'
import { usePlayStore } from '../../store/playStore'
import { MediaControls } from './MediaControls'
import { useClipPlayer } from './useClipPlayer'
import './media.css'

type MediaQuestion = Extract<Question, { type: 'audio' | 'video' | 'image' }>

/** Reproductor de la pregunta abierta; solo se monta en la pantalla de juego con el control. */
export function MediaStage({ question }: { question: MediaQuestion }) {
  return question.type === 'image' ? (
    <ImageStage question={question} />
  ) : (
    <AvStage question={question} />
  )
}

const COVER: Record<string, string> = {
  idle: 'Vídeo listo',
  paused: 'Vídeo en pausa',
  ended: 'Fin del fragmento',
  error: 'Vídeo no disponible',
}

function AvStage({ question }: { question: AvQuestion }) {
  const host = useRef<HTMLDivElement>(null)
  useClipPlayer(question, host)
  const playback = usePlayStore((s) => s.playback)
  const mediaCommand = usePlayStore((s) => s.mediaCommand)
  const stepCount = question.type === 'audio' ? (question.revealSteps?.length ?? 0) : 0
  const youtube = question.media.kind === 'youtube'
  // La interfaz de YouTube puede mostrar el título al cargar o pausar: se tapa siempre menos sonando
  const cover =
    question.type === 'audio'
      ? 'Solo audio'
      : youtube && playback.status !== 'playing'
        ? COVER[playback.status]
        : null

  return (
    <div
      role="group"
      aria-label={question.type === 'audio' ? 'Reproductor de audio' : 'Reproductor de vídeo'}
      className="media"
    >
      <div className={`media__screen media__screen--${question.type}`}>
        <div ref={host} className="media__host" />
        {cover && (
          <div className="media__cover" aria-hidden="true">
            {cover}
          </div>
        )}
      </div>
      <MediaControls
        kind={question.type}
        playback={playback}
        stepCount={stepCount}
        autoplayHelp
        onCommand={(command, fromStep) => void mediaCommand(command, fromStep)}
      />
    </div>
  )
}

function ImageStage({ question }: { question: Extract<MediaQuestion, { type: 'image' }> }) {
  const attempt = usePlayStore((s) => s.mediaAttempt)
  const playback = usePlayStore((s) => s.playback)
  const mediaCommand = usePlayStore((s) => s.mediaCommand)

  return (
    <div role="group" aria-label="Imagen de la pregunta" className="media media--image">
      {playback.status !== 'error' && (
        <img
          key={attempt}
          className="media__image"
          src={fileUrl(question.src, import.meta.env.BASE_URL)}
          alt="Imagen de la pregunta"
          onError={() =>
            usePlayStore.getState().reportPlayback({ status: 'error', error: ERROR_FILE('image') })
          }
        />
      )}
      <MediaControls
        kind="image"
        playback={playback}
        stepCount={0}
        onCommand={(command) => void mediaCommand(command)}
      />
    </div>
  )
}
