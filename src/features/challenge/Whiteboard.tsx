import { useRef, useState, type PointerEvent } from 'react'
import {
  VIEW_HEIGHT,
  VIEW_WIDTH,
  clearStrokes,
  extendStroke,
  startStroke,
  toViewBox,
  undoStroke,
  type Strokes,
} from './strokes'

interface Props {
  /** Se puede dibujar (solo con el reto en marcha). */
  active: boolean
}

export const WHITEBOARD_HELP =
  'Dibuja con el ratón, el dedo o un lápiz. Sin puntero, dibuja en papel.'

/** Pizarra del reto de dibujo: SVG con eventos de puntero. Los trazos son locales y efímeros. */
export function Whiteboard({ active }: Props) {
  const [strokes, setStrokes] = useState<Strokes>([])
  const drawing = useRef(false)

  const point = (e: PointerEvent<SVGSVGElement>) =>
    toViewBox(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())

  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    if (!active) return
    drawing.current = true
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const p = point(e)
    setStrokes((s) => startStroke(s, p))
  }
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!active || !drawing.current) return
    const p = point(e)
    setStrokes((s) => extendStroke(s, p))
  }
  const onEnd = () => {
    drawing.current = false
  }

  return (
    <div role="group" aria-label="Pizarra" className="whiteboard">
      <svg
        role="img"
        aria-label="Pizarra de dibujo"
        aria-disabled={!active}
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        className={active ? 'whiteboard__svg' : 'whiteboard__svg whiteboard__svg--locked'}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onEnd}
        onPointerCancel={onEnd}
      >
        {strokes.map((stroke, i) => (
          <polyline
            key={i}
            fill="none"
            stroke="#111"
            strokeWidth={6}
            strokeLinecap="round"
            strokeLinejoin="round"
            points={(stroke.length === 1 ? [...stroke, ...stroke] : stroke)
              .map((p) => `${Math.round(p.x)},${Math.round(p.y)}`)
              .join(' ')}
          />
        ))}
      </svg>
      <div className="whiteboard__buttons">
        <button type="button" disabled={!active} onClick={() => setStrokes(undoStroke)}>
          Deshacer trazo
        </button>
        <button type="button" disabled={!active} onClick={() => setStrokes(clearStrokes())}>
          Borrar todo
        </button>
      </div>
      <p className="whiteboard__help">{WHITEBOARD_HELP}</p>
    </div>
  )
}
