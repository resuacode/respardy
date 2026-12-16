import { useState } from 'react'
import type { Action, Game, GameState } from '../../domain'
import { QuestionModal } from './QuestionModal'

/** Modal con su propio estado «revelada», para probarlo sin el store. */
export function ModalHarness(props: {
  game: Game
  state: GameState
  onAction: (a: Action) => boolean
}) {
  const [revealed, setRevealed] = useState(false)
  return <QuestionModal {...props} revealed={revealed} onReveal={() => setRevealed(true)} />
}
