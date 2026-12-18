import type { Question } from '../../domain'

type Kind = Extract<Question, { type: 'challenge' }>['kind']

export const KINDS: Record<Kind, { label: string; rule: string }> = {
  imitation: { label: 'Imitación', rule: 'sonido, voz o personaje que indica el secreto.' },
  drawing: {
    label: 'Dibujo',
    rule: 'sin hablar ni escribir letras o números. Tu equipo adivina.',
  },
  mime: { label: 'Mímica', rule: 'sin hablar. Tu equipo adivina.' },
}
