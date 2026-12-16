import type { MediaCommand, PlaybackView } from '../../media/playback'

interface Props {
  kind: 'audio' | 'video' | 'image'
  playback: PlaybackView
  /** Número de pistas progresivas (0 = sin pistas). */
  stepCount: number
  /** Desactiva todo (p. ej. presentador desconectado). */
  disabled?: boolean
  /** Muestra por qué hay que pulsar «Reproducir» (pantalla de juego). */
  autoplayHelp?: boolean
  onCommand: (command: MediaCommand, fromStep?: number) => void
}

const STATUS_TEXT: Record<PlaybackView['status'], string> = {
  idle: 'Detenido',
  playing: 'Reproduciendo',
  paused: 'En pausa',
  ended: 'Fragmento terminado',
  error: 'Error de carga',
}

export const AUTOPLAY_HELP =
  'Pulsa Reproducir para empezar: el navegador no deja iniciar el sonido solo.'
export const BLOCKED_NOTICE =
  'El navegador ha bloqueado el sonido. Pulsa «Reproducir» una vez en la pantalla de juego; después podrás controlarlo desde el presentador.'

/** Controles y estado de la reproducción; los usan la pantalla de juego y el presentador. */
export function MediaControls({
  kind,
  playback,
  stepCount,
  disabled = false,
  autoplayHelp = false,
  onCommand,
}: Props) {
  const { status, step, blocked, error } = playback
  const failed = status === 'error'
  const off = disabled || failed
  const retry = failed && (
    <>
      <p role="alert" className="media__error">
        {error}
      </p>
      <button type="button" disabled={disabled} onClick={() => onCommand('retry')}>
        Reintentar
      </button>
    </>
  )

  if (kind === 'image') return <div className="media__controls">{retry}</div>

  return (
    <div className="media__controls">
      <p role="status" className="media__status">
        {STATUS_TEXT[status]}
      </p>
      {stepCount > 0 && (
        <p className="media__step">
          Pista {Math.min(step, stepCount - 1) + 1} de {stepCount}
        </p>
      )}
      <div role="group" aria-label="Controles de reproducción" className="media__buttons">
        {status === 'playing' ? (
          <button type="button" disabled={off} onClick={() => onCommand('pause')}>
            Pausar
          </button>
        ) : (
          <button type="button" disabled={off} onClick={() => onCommand('play')}>
            Reproducir
          </button>
        )}
        <button type="button" disabled={off} onClick={() => onCommand('replay')}>
          Repetir fragmento
        </button>
        {stepCount > 0 && (
          <button
            type="button"
            disabled={off || step >= stepCount - 1}
            onClick={() => onCommand('nextStep', step)}
          >
            Siguiente pista
          </button>
        )}
      </div>
      {autoplayHelp && status === 'idle' && <p role="note">{AUTOPLAY_HELP}</p>}
      {blocked && !failed && (
        <p role="alert" className="media__blocked">
          {BLOCKED_NOTICE}
        </p>
      )}
      {retry}
    </div>
  )
}
