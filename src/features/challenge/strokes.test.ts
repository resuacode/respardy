import { describe, expect, it } from 'vitest'
import {
  VIEW_HEIGHT,
  VIEW_WIDTH,
  clearStrokes,
  extendStroke,
  startStroke,
  toViewBox,
  undoStroke,
} from './strokes'

const p = (x: number, y: number) => ({ x, y })

describe('strokes (puro)', () => {
  it('startStroke añade un trazo nuevo con un punto, sin mutar', () => {
    const before = [[p(1, 1)]]
    const after = startStroke(before, p(5, 5))
    expect(after).toEqual([[p(1, 1)], [p(5, 5)]])
    expect(before).toEqual([[p(1, 1)]])
  })

  it('extendStroke añade puntos al último trazo, sin mutar', () => {
    const before = [[p(1, 1)], [p(5, 5)]]
    const after = extendStroke(before, p(6, 6))
    expect(after).toEqual([[p(1, 1)], [p(5, 5), p(6, 6)]])
    expect(before[1]).toEqual([p(5, 5)])
    expect(extendStroke([], p(1, 1))).toEqual([])
  })

  it('undoStroke quita el último trazo y no falla con la pizarra vacía', () => {
    expect(undoStroke([[p(1, 1)], [p(2, 2)]])).toEqual([[p(1, 1)]])
    expect(undoStroke([])).toEqual([])
  })

  it('clearStrokes deja la pizarra vacía', () => {
    expect(clearStrokes()).toEqual([])
  })

  it('toViewBox convierte coordenadas de pantalla al viewBox', () => {
    const rect = { left: 100, top: 50, width: 500, height: 300 }
    expect(toViewBox(100, 50, rect)).toEqual(p(0, 0))
    expect(toViewBox(350, 200, rect)).toEqual(p(VIEW_WIDTH / 2, VIEW_HEIGHT / 2))
    expect(toViewBox(600, 350, rect)).toEqual(p(VIEW_WIDTH, VIEW_HEIGHT))
  })

  it('toViewBox no divide por cero con un rectángulo de tamaño 0', () => {
    const { x, y } = toViewBox(10, 20, { left: 0, top: 0, width: 0, height: 0 })
    expect(Number.isFinite(x)).toBe(true)
    expect(Number.isFinite(y)).toBe(true)
  })
})
