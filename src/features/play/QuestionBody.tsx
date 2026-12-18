import type { ReactNode } from 'react'
import type { Question } from '../../domain'

interface Props {
  question: Question
  revealed: boolean
  /** Marca la opción correcta en la lista (vista privada del presentador). */
  showCorrect?: boolean
  /** Reproductor o controles de la pregunta multimedia (audio, vídeo, imagen). */
  media?: ReactNode
}

export function QuestionBody({ question, revealed, showCorrect = false, media }: Props) {
  return (
    <div className="question">
      <p className="question__prompt">{question.prompt}</p>
      {question.type === 'choice' && (
        <ol className="question__options" aria-label="Opciones" type="A">
          {question.options.map((o, i) => (
            <li key={i}>
              {o}
              {showCorrect && i === question.correctIndex && (
                <strong className="question__correct"> ✔ Correcta</strong>
              )}
            </li>
          ))}
        </ol>
      )}
      {media}
      {revealed && (
        <div className="question__answer">
          <h3>Solución</h3>
          {question.type === 'challenge' && (
            <div className="question__secret">
              <h4>Secreto</h4>
              <p>{question.secret}</p>
            </div>
          )}
          {question.type === 'choice' && (
            <p>Opción correcta: {question.options[question.correctIndex]}</p>
          )}
          {question.answer && <p>{question.answer}</p>}
        </div>
      )}
    </div>
  )
}
