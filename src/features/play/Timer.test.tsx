import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Timer } from './Timer'

describe('Timer', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('US1-7: cuenta atrás por segundos y avisa al llegar a 0', () => {
    render(<Timer seconds={3} resetKey="a" />)
    expect(screen.getByRole('timer')).toHaveTextContent('3 s')
    act(() => void vi.advanceTimersByTime(1000))
    expect(screen.getByRole('timer')).toHaveTextContent('2 s')
    act(() => void vi.advanceTimersByTime(5000))
    expect(screen.getByRole('timer')).toHaveTextContent('¡Tiempo!')
  })

  it('se reinicia al cambiar la casilla', () => {
    const { rerender } = render(<Timer seconds={3} resetKey="a" />)
    act(() => void vi.advanceTimersByTime(2000))
    rerender(<Timer seconds={5} resetKey="b" />)
    expect(screen.getByRole('timer')).toHaveTextContent('5 s')
  })

  it('004 FR-010: informa del tiempo restante y del total en cada tick', () => {
    const onTick = vi.fn()
    render(<Timer seconds={3} resetKey="a" onTick={onTick} />)
    expect(onTick).toHaveBeenLastCalledWith(3, 3)
    act(() => void vi.advanceTimersByTime(1000))
    expect(onTick).toHaveBeenLastCalledWith(2, 3)
  })
})
