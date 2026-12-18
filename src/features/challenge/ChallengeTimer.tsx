import { useEffect, useState } from 'react'
import { TimerView } from '../play/Timer'

interface Props {
  seconds: number
  resetKey: string
  /** Solo cuenta mientras el reto está en marcha. */
  running: boolean
  /** Avisa del tiempo restante y del total cada vez que cambia. */
  onTick?: (left: number, total: number) => void
  /** Se llama cuando el tiempo llega a cero con el reto en marcha. */
  onTimeUp?: () => void
}

/** Cuenta atrás propia del reto: arranca con «Empezar», no al abrir la casilla. */
export function ChallengeTimer({ seconds, resetKey, running, onTick, onTimeUp }: Props) {
  const [state, setState] = useState({ key: resetKey, left: seconds })
  // Reinicio durante el render al cambiar de casilla, para no mostrar un valor viejo
  if (state.key !== resetKey) setState({ key: resetKey, left: seconds })
  const left = state.key === resetKey ? state.left : seconds

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      setState((s) => (s.left > 0 ? { ...s, left: s.left - 1 } : s))
    }, 1000)
    return () => clearInterval(id)
  }, [running, resetKey])

  useEffect(() => onTick?.(left, seconds), [left, seconds, onTick])
  useEffect(() => {
    if (running && left === 0) onTimeUp?.()
  }, [running, left, onTimeUp])

  return <TimerView left={left} />
}
