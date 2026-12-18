import type { Question } from '../../domain'

const CHALLENGE = { imitation: 'imitación', drawing: 'dibujo', mime: 'mímica' } as const

/** Tipo de pregunta en texto (nunca solo color o icono). */
export function typeLabel(q: Question): string {
  switch (q.type) {
    case 'open':
      return 'Abierta'
    case 'choice':
      return 'Opciones'
    case 'audio':
      return 'Audio'
    case 'video':
      return 'Vídeo'
    case 'image':
      return 'Imagen'
    case 'challenge':
      return `Reto: ${CHALLENGE[q.kind]}`
  }
}
