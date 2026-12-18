import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChallengeTimer } from './ChallengeTimer'

describe('ChallengeTimer', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('en preparación muestra el total y no cuenta', () => {
    const onTick = vi.fn()
    render(<ChallengeTimer seconds={5} resetKey="a" running={false} onTick={onTick} />)
    expect(screen.getByRole('timer')).toHaveTextContent('5 s')
    act(() => void vi.advanceTimersByTime(3000))
    expect(screen.getByRole('timer')).toHaveTextContent('5 s')
    expect(onTick).toHaveBeenLastCalledWith(5, 5)
  })

  it('en marcha cuenta cada segundo y publica el tiempo', () => {
    const onTick = vi.fn()
    const { rerender } = render(
      <ChallengeTimer seconds={5} resetKey="a" running={false} onTick={onTick} />,
    )
    rerender(<ChallengeTimer seconds={5} resetKey="a" running onTick={onTick} />)
    act(() => void vi.advanceTimersByTime(2000))
    expect(screen.getByRole('timer')).toHaveTextContent('3 s')
    expect(onTick).toHaveBeenLastCalledWith(3, 5)
  })

  it('al llegar a 0 avisa una sola vez', () => {
    const onTimeUp = vi.fn()
    render(<ChallengeTimer seconds={2} resetKey="a" running onTimeUp={onTimeUp} />)
    act(() => void vi.advanceTimersByTime(10000))
    expect(screen.getByRole('timer')).toHaveTextContent('¡Tiempo!')
    expect(onTimeUp).toHaveBeenCalledTimes(1)
  })

  it('al dejar de correr se queda quieto', () => {
    const { rerender } = render(<ChallengeTimer seconds={5} resetKey="a" running />)
    act(() => void vi.advanceTimersByTime(2000))
    rerender(<ChallengeTimer seconds={5} resetKey="a" running={false} />)
    act(() => void vi.advanceTimersByTime(5000))
    expect(screen.getByRole('timer')).toHaveTextContent('3 s')
  })

  it('se reinicia al cambiar de casilla', () => {
    const { rerender } = render(<ChallengeTimer seconds={5} resetKey="a" running />)
    act(() => void vi.advanceTimersByTime(2000))
    rerender(<ChallengeTimer seconds={8} resetKey="b" running={false} />)
    expect(screen.getByRole('timer')).toHaveTextContent('8 s')
  })
})
