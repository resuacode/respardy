interface Props {
  canUndo: boolean
  onUndo: () => void
  onPassTurn: () => void
}

export function Controls({ canUndo, onUndo, onPassTurn }: Props) {
  return (
    <div className="controls__buttons">
      <button type="button" disabled={!canUndo} onClick={onUndo}>
        Deshacer
      </button>
      <button type="button" onClick={onPassTurn}>
        Pasar turno
      </button>
    </div>
  )
}
