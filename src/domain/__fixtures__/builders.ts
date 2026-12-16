import { applyAction } from '../engine/applyAction'
import { createInitialState } from '../engine/initialState'
import type { Action, GameState } from '../engine/types'
import { DEFAULT_SETTINGS, SCHEMA_VERSION, type Category, type Game } from '../schema/game'
import type { Question } from '../schema/question'
import type { Team } from '../schema/team'
import { deepFreeze } from './deepFreeze'

export function buildQuestion(points: number, overrides: Partial<Question> = {}): Question {
  return {
    type: 'open',
    points,
    prompt: `Pregunta de ${points}`,
    answer: 'Respuesta',
    ...overrides,
  } as Question
}

export function buildCategory(
  id: string,
  rows: number[] = [100, 200],
  overrides: Partial<Category> = {},
): Category {
  return {
    id,
    name: `Categoría ${id}`,
    mode: 'team',
    questions: rows.map((r) => buildQuestion(r)),
    ...overrides,
  }
}

export function buildTeam(id: string, overrides: Partial<Team> = {}): Team {
  return { id, name: `Equipo ${id.toUpperCase()}`, color: '#123456', ...overrides }
}

/** Partida por defecto: equipos A y B, categorías c1 y c2, filas [100, 200]. */
export function buildGame(overrides: Partial<Game> = {}): Game {
  const rows = overrides.rows ?? [100, 200]
  return {
    schemaVersion: SCHEMA_VERSION as 1,
    id: 'test',
    title: 'Partida de prueba',
    rows,
    categories: [buildCategory('c1', rows), buildCategory('c2', rows)],
    teams: [buildTeam('a'), buildTeam('b')],
    ...overrides,
    settings: { ...DEFAULT_SETTINGS, ...overrides.settings },
  }
}

/** Aplica acciones en cadena sobre entradas congeladas; falla ante un rechazo inesperado. */
export function play(game: Game, actions: Action[], from?: GameState): GameState {
  deepFreeze(game)
  let state = deepFreeze(from ?? createInitialState(game))
  for (const action of actions) {
    const result = applyAction(game, state, action)
    if (!result.ok) {
      throw new Error(`Acción rechazada ${JSON.stringify(action)}: ${result.error.code}`)
    }
    state = deepFreeze(result.value)
  }
  return state
}
