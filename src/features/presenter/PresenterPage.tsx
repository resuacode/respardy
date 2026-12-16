import { getStealCandidates } from '../../domain'
import type { Transport } from '../../sync/transport'
import { Scoreboard } from '../play/Scoreboard'
import '../play/play.css'
import './presenter.css'
import { PresenterQuestion } from './PresenterQuestion'
import { usePresenterLink } from './usePresenterLink'

interface Props {
  /** Abre el canal con la pantalla de juego (por defecto, el del navegador). */
  connect?: () => Transport | null
}

const STATUS_TEXT = {
  connecting: 'Conectando…',
  connected: 'Conectado',
  disconnected: 'Desconectado: abre o recarga la pantalla de juego',
  unsupported: 'Este navegador no permite sincronizar ventanas',
} as const

export function PresenterPage({ connect }: Props) {
  const { view, send } = usePresenterLink(connect)
  const { snapshot, status, error } = view
  const game = snapshot?.game ?? null
  const state = snapshot?.state ?? null
  const live = status === 'connected' && snapshot && game && state

  const act = (action: Parameters<typeof send>[0]) => send(action)

  return (
    <main className="play presenter">
      <p role="note" className="presenter__banner">
        Vista del presentador: no proyectar
      </p>
      <h1>{game?.title ?? 'Respardy'}</h1>
      <p role="status" className="presenter__status">
        {STATUS_TEXT[status]}
      </p>
      {error && (
        <p role="alert" className="play__error">
          {error}
        </p>
      )}
      {!live ? (
        <p>No hay ninguna partida abierta en la pantalla de juego. Abre la partida en #/jugar.</p>
      ) : (
        <>
          <Scoreboard game={game} state={state} />
          {state.active && (
            <>
              <PresenterQuestion game={game} state={state} revealed={snapshot.revealed} />
              {state.active.awaitingSteal && (
                <div role="group" aria-label="Equipo que roba" className="modal__steal">
                  {getStealCandidates(game, state).map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => act({ kind: 'action', action: { type: 'steal', teamId: id } })}
                    >
                      {game.teams.find((t) => t.id === id)!.name}
                    </button>
                  ))}
                </div>
              )}
              <div className="modal__actions">
                <button type="button" onClick={() => act({ kind: 'reveal' })}>
                  Revelar respuesta
                </button>
                {!state.active.awaitingSteal && (
                  <>
                    <button
                      type="button"
                      onClick={() => act({ kind: 'action', action: { type: 'markCorrect' } })}
                    >
                      Acierto
                    </button>
                    <button
                      type="button"
                      onClick={() => act({ kind: 'action', action: { type: 'markWrong' } })}
                    >
                      Fallo
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </>
      )}
    </main>
  )
}
