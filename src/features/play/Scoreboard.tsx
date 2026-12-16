import type { Game, GameState } from '../../domain'

interface Props {
  game: Game
  state: GameState
}

export function Scoreboard({ game, state }: Props) {
  return (
    <ul className="scoreboard" aria-label="Marcador">
      {game.teams.map((t) => {
        const turn = t.id === state.turnTeamId
        const score = state.scores[t.id]
        return (
          <li
            key={t.id}
            className={turn ? 'team team--turn' : 'team'}
            style={{ borderColor: t.color }}
            aria-current={turn ? 'true' : undefined}
            aria-label={`${t.name}: ${score} puntos${turn ? ', turno' : ''}`}
          >
            <span className="team__swatch" style={{ background: t.color }} aria-hidden="true" />
            <span className="team__name">{t.name}</span>
            <span className="team__score" aria-hidden="true">
              {score}
            </span>
            {state.active?.responderId === t.id &&
              !state.active.awaitingSteal &&
              state.active.member && (
                <span className="team__member">Responde: {state.active.member}</span>
              )}
            {turn && (
              <span className="team__turn" aria-hidden="true">
                ▶ Turno
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}
