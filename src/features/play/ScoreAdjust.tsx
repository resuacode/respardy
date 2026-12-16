import { useState, type FormEvent } from 'react'
import type { Game } from '../../domain'

interface Props {
  game: Game
  onAdjust: (teamId: string, delta: number) => void
}

export function ScoreAdjust({ game, onAdjust }: Props) {
  const [teamId, setTeamId] = useState(game.teams[0].id)
  const [amount, setAmount] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    // Number('') es 0 y el dominio lo rechaza con su mensaje; no se valida aquí
    onAdjust(teamId, Number(amount))
    setAmount('')
  }

  return (
    <form className="adjust" role="group" aria-label="Ajustar puntos" onSubmit={submit}>
      <label>
        Equipo
        <select value={teamId} onChange={(e) => setTeamId(e.target.value)}>
          {game.teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Puntos
        <input
          type="number"
          step="any"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </label>
      <button type="submit">Aplicar</button>
    </form>
  )
}
