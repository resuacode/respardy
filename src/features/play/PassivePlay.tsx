interface Props {
  title: string
  onTakeover: () => void
}

/** Pantalla de juego duplicada: no actúa sobre la partida hasta tomar el control. */
export function PassivePlay({ title, onTakeover }: Props) {
  return (
    <main className="play">
      <h1>{title}</h1>
      <div role="alert">
        <p>La partida ya está abierta en otra ventana.</p>
        <p>Usa esa ventana o toma el control desde aquí; la otra quedará en modo aviso.</p>
      </div>
      <button type="button" onClick={onTakeover}>
        Tomar el control
      </button>
    </main>
  )
}
