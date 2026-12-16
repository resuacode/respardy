import { isCellUsed, type Game, type GameState } from '../../domain'

interface Props {
  game: Game
  state: GameState
  onSelect: (categoryId: string, value: number) => void
  /** Deshabilita todas las casillas (p. ej. con una pregunta ya abierta). */
  locked?: boolean
}

export function Board({ game, state, onSelect, locked = false }: Props) {
  return (
    <table className="board">
      <thead>
        <tr>
          {game.categories.map((c) => (
            <th key={c.id} scope="col">
              {c.name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {game.rows.map((value) => (
          <tr key={value}>
            {game.categories.map((c) => {
              const used = isCellUsed(state, c.id, value)
              return (
                <td key={c.id}>
                  <button
                    type="button"
                    className="cell"
                    disabled={used || locked}
                    aria-label={used ? `${c.name} ${value}, usada` : `${c.name} ${value}`}
                    onClick={() => onSelect(c.id, value)}
                  >
                    {used ? '' : value}
                  </button>
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
