import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { buildGame } from '../../domain/__fixtures__/builders'
import type { Game } from '../../domain'
import { usePlayStore } from '../../store/playStore'
import { PlayPage } from './PlayPage'

/** Reinicia el store y el almacenamiento antes de cada test. */
export function resetPlay() {
  localStorage.clear()
  usePlayStore.setState({
    game: null,
    state: null,
    loadErrors: [],
    notice: null,
    error: null,
    revealed: false,
    timeLeft: null,
    timeTotal: null,
    rev: 0,
    playback: { status: 'idle', step: 0, blocked: false, error: null },
    playbackRequest: null,
    mediaAttempt: 0,
    challenge: { phase: 'preparation', actor: null },
  })
}

/** Monta la pantalla de juego con una partida concreta (por defecto, 2 equipos × 2×2). */
export function renderPlay(game: Game = buildGame()) {
  return render(
    <MemoryRouter>
      <PlayPage game={game} />
    </MemoryRouter>,
  )
}
