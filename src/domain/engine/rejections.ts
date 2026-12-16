import { err } from '../result'
import type { Rejection, RejectionCode } from './types'

const MESSAGES: Record<RejectionCode, string> = {
  GAME_FINISHED: 'La partida ha terminado.',
  UNKNOWN_CELL: 'Esa casilla no existe en el tablero.',
  CELL_USED: 'Esa casilla ya se ha jugado.',
  ACTIVE_CELL_PRESENT: 'Hay una casilla en juego: resuélvela antes.',
  NO_ACTIVE_CELL: 'No hay ninguna casilla en juego.',
  AWAITING_STEAL: 'Nadie está respondiendo: elige un equipo para robar o salta la casilla.',
  STEAL_DISABLED: 'El robo no está activado en esta partida.',
  STEAL_NOT_AVAILABLE: 'Ahora no se puede robar: primero tiene que haber un fallo.',
  TEAM_ALREADY_TRIED: 'Ese equipo ya ha intentado responder esta pregunta.',
  UNKNOWN_TEAM: 'Ese equipo no existe.',
  ZERO_ADJUSTMENT: 'El ajuste de puntuación debe ser distinto de 0.',
  INVALID_ADJUSTMENT: 'El ajuste de puntuación debe ser un número entero.',
  NOTHING_TO_UNDO: 'No hay nada que deshacer.',
}

export const reject = (code: RejectionCode) => err<Rejection>({ code, message: MESSAGES[code] })
