/** Trazos de la pizarra: funciones puras e inmutables (specs/006-challenges/data-model.md). */
export const VIEW_WIDTH = 1000
export const VIEW_HEIGHT = 600

export interface Point {
  x: number
  y: number
}
export type Stroke = Point[]
export type Strokes = Stroke[]

export const startStroke = (strokes: Strokes, p: Point): Strokes => [...strokes, [p]]

export const extendStroke = (strokes: Strokes, p: Point): Strokes =>
  strokes.length === 0 ? strokes : [...strokes.slice(0, -1), [...strokes[strokes.length - 1], p]]

export const undoStroke = (strokes: Strokes): Strokes => strokes.slice(0, -1)

export const clearStrokes = (): Strokes => []

/** Convierte coordenadas de pantalla a las del `viewBox`, tolerando un rectángulo de tamaño 0. */
export function toViewBox(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
): Point {
  return {
    x: ((clientX - rect.left) / (rect.width || 1)) * VIEW_WIDTH,
    y: ((clientY - rect.top) / (rect.height || 1)) * VIEW_HEIGHT,
  }
}
