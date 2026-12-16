import { getRanking, type Game, type GameState } from '../../domain'

interface Props {
  game: Game
  state: GameState
  onUndo: () => void
  onNewGame: () => void
}

export function Standings({ game, state, onUndo, onNewGame }: Props) {
  const ranking = getRanking(game, state)
  return (
    <section className="standings">
      <h2>Clasificación</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Posición</th>
            <th scope="col">Equipo</th>
            <th scope="col">Puntos</th>
          </tr>
        </thead>
        <tbody>
          {ranking.map((r) => (
            <tr key={r.teamId} className={r.position === 1 ? 'standings__winner' : undefined}>
              <td>{r.position}</td>
              <td>{r.name}</td>
              <td>{r.score}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="standings__actions">
        <button type="button" onClick={onUndo}>
          Deshacer
        </button>
        <button type="button" onClick={onNewGame}>
          Nueva partida
        </button>
      </div>
    </section>
  )
}
