import { fireEvent } from '@testing-library/react'
import {
  buildCategory,
  buildGame,
  buildQuestion,
  buildTeam,
} from '../../domain/__fixtures__/builders'
import type { Game } from '../../domain'

export const SECRET = 'SECRETO-XYZ'
export const ANSWER = 'Respuesta-ABC'

const challenge = (points: number, kind: 'imitation' | 'drawing' | 'mime', extra = {}) =>
  buildQuestion(points, {
    type: 'challenge',
    kind,
    secret: `${SECRET}-${kind}`,
    answer: `${ANSWER}-${kind}`,
    timeLimit: 5,
    ...extra,
  } as never)

/**
 * Partida con retos:
 * - c1 (por equipo): 100 mímica, 200 dibujo, 300 imitación.
 * - c2 (individual): 100 mímica.
 * - c3 (por equipo): 100 pregunta abierta.
 * El equipo A tiene miembros (Ana, Luis); el B no. El robo está activo.
 */
export function challengeGame(overrides: Partial<Game> = {}): Game {
  const rows = [100, 200, 300]
  const c1 = buildCategory('c1', rows)
  c1.questions = [challenge(100, 'mime'), challenge(200, 'drawing'), challenge(300, 'imitation')]
  const c2 = buildCategory('c2', rows, { mode: 'individual' })
  c2.questions = [challenge(100, 'mime'), buildQuestion(200), buildQuestion(300)]
  const c3 = buildCategory('c3', rows)
  return buildGame({
    rows,
    categories: [c1, c2, c3],
    teams: [buildTeam('a', { members: ['Ana', 'Luis'] }), buildTeam('b')],
    settings: { penalizeWrong: false, allowSteal: true, timerDefault: 30 },
    ...overrides,
  })
}

/** Dibuja un trazo en el SVG de la pizarra (jsdom no construye `PointerEvent` con coordenadas). */
export function drawStroke(svg: Element, points: { x: number; y: number }[]) {
  const [first, ...rest] = points
  const at = (p: { x: number; y: number }) => ({ clientX: p.x, clientY: p.y, pointerId: 1 })
  fireEvent.pointerDown(svg, at(first))
  for (const p of rest) fireEvent.pointerMove(svg, at(p))
  const last = rest.at(-1) ?? first
  fireEvent.pointerUp(svg, at(last))
}
