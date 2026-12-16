import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { usePlayStore } from '../../store/playStore'
import { canUndo } from '../../domain'
import type { Transport } from '../../sync/transport'
import { useLeader } from '../presenter/useLeader'
import { Board } from './Board'
import { Controls } from './Controls'
import { PassivePlay } from './PassivePlay'
import { QuestionModal } from './QuestionModal'
import { ScoreAdjust } from './ScoreAdjust'
import { Scoreboard } from './Scoreboard'
import { Standings } from './Standings'
import './play.css'

interface Props {
  /** Abre el canal con la ventana del presentador (por defecto, el del navegador). */
  connect?: () => Transport | null
  /** Partida a jugar; sin ella se reanuda la partida en curso guardada. */
  game?: unknown
}

/** Abre (o reutiliza) la ventana del presentador. */
function openPresenterWindow() {
  window.open(`${window.location.href.split('#')[0]}#/presentador`, 'respardy-presentador')
}

export function PlayPage({ game: input, connect }: Props) {
  const { game, state, error, notice, loadErrors, init, dispatch, newGame } = usePlayStore()
  const revealed = usePlayStore((s) => s.revealed)
  const reveal = usePlayStore((s) => s.reveal)
  const setTimeLeft = usePlayStore((s) => s.setTimeLeft)

  useEffect(() => init(input), [init, input])
  const { role, takeover } = useLeader(connect)

  if (role === 'passive') {
    return <PassivePlay title={game?.title ?? 'Respardy'} onTakeover={takeover} />
  }

  if (loadErrors.length > 0) {
    return (
      <main className="play">
        <div role="alert">
          <h1>La partida no es válida</h1>
          <ul>
            {loadErrors.map((e, i) => (
              <li key={i}>
                {e.location}: {e.message}
              </li>
            ))}
          </ul>
        </div>
      </main>
    )
  }
  if (!game || !state) {
    return (
      <main className="play">
        <h1>Respardy</h1>
        {notice && <p role="status">{notice}</p>}
        <p>No hay ninguna partida en curso</p>
        <Link to="/editor">Ir al editor</Link>
      </main>
    )
  }

  const header = (
    <>
      <h1>{game.title}</h1>
      {notice && <p role="status">{notice}</p>}
    </>
  )

  if (state.finished && !state.active) {
    return (
      <main className="play">
        {header}
        <Standings
          game={game}
          state={state}
          onUndo={() => dispatch({ type: 'undo' })}
          onNewGame={newGame}
        />
      </main>
    )
  }

  return (
    <main className="play">
      {header}
      {error && (
        <p role="alert" className="play__error">
          {error}
        </p>
      )}
      <Scoreboard game={game} state={state} />
      <Board
        game={game}
        state={state}
        onSelect={(categoryId, value) => dispatch({ type: 'selectCell', categoryId, value })}
      />
      <QuestionModal
        game={game}
        state={state}
        onAction={dispatch}
        revealed={revealed}
        onReveal={reveal}
        onTick={setTimeLeft}
      />
      <footer className="controls">
        <Controls
          canUndo={canUndo(state)}
          onUndo={() => dispatch({ type: 'undo' })}
          onPassTurn={() => dispatch({ type: 'passTurn' })}
        />
        <ScoreAdjust
          game={game}
          onAdjust={(teamId, delta) => dispatch({ type: 'adjustScore', teamId, delta })}
        />
        <button type="button" className="play__presenter" onClick={openPresenterWindow}>
          Abrir ventana del presentador
        </button>
      </footer>
    </main>
  )
}
