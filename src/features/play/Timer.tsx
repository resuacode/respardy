import { useCountdown } from './useCountdown'

interface Props {
  seconds: number
  resetKey: string
}

export function Timer({ seconds, resetKey }: Props) {
  const left = useCountdown(seconds, resetKey)
  return (
    <p role="timer" className={left === 0 ? 'timer timer--over' : 'timer'}>
      {left === 0 ? '¡Tiempo!' : `${left} s`}
    </p>
  )
}
