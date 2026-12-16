import { useEffect } from 'react'
import { useCountdown } from './useCountdown'

interface Props {
  seconds: number
  resetKey: string
  /** Avisa del tiempo restante y del total cada vez que cambia. */
  onTick?: (left: number, total: number) => void
}

export function Timer({ seconds, resetKey, onTick }: Props) {
  const left = useCountdown(seconds, resetKey)
  useEffect(() => onTick?.(left, seconds), [left, seconds, onTick])
  return <TimerView left={left} />
}

/** Temporizador de solo lectura (lo usa también la ventana del presentador). */
export function TimerView({ left }: { left: number }) {
  return (
    <p role="timer" className={left === 0 ? 'timer timer--over' : 'timer'}>
      {left === 0 ? '¡Tiempo!' : `${left} s`}
    </p>
  )
}
