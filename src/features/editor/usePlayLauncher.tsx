import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { validateGame, type Game } from '../../domain'
import { loadSavedGame } from '../../store/persistence'
import { usePlayStore } from '../../store/playStore'
import { ConfirmDialog } from './ConfirmDialog'

/**
 * «Jugar» desde el editor: empieza, reanuda o pide confirmación según la partida en curso
 * (research R1). Devuelve la función y el diálogo que debe pintarse.
 */
export function usePlayLauncher(): { launch: (game: Game) => void; dialog: ReactNode } {
  const navigate = useNavigate()
  const [pending, setPending] = useState<Game | null>(null)

  const begin = (game: Game) => {
    if (usePlayStore.getState().start(game)) navigate('/jugar')
  }

  const launch = (draft: Game) => {
    const result = validateGame(draft)
    if (!result.ok) return
    const game = result.value
    const saved = loadSavedGame()
    if (!saved || saved.state.finished || saved.state.history.length === 0) return begin(game)
    if (JSON.stringify(saved.game) === JSON.stringify(game)) return navigate('/jugar')
    setPending(game)
  }

  const dialog = pending && (
    <ConfirmDialog
      title="Hay una partida en curso"
      confirmLabel="Empezar partida nueva"
      onCancel={() => setPending(null)}
      onConfirm={() => {
        setPending(null)
        begin(pending)
      }}
    >
      <p>Si empiezas «{pending.title}», se perderá el progreso de la partida en curso.</p>
    </ConfirmDialog>
  )

  return { launch, dialog }
}
