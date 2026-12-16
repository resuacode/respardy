import type { Question } from '../../domain'

interface Props {
  question: Question
  revealed: boolean
  /** Marca la opción correcta en la lista (vista privada del presentador). */
  showCorrect?: boolean
}

// Se sustituirán por la reproducción multimedia (005) y la dinámica de retos (006)
const PLACEHOLDERS: Partial<Record<Question['type'], string>> = {
  audio: 'Contenido multimedia disponible próximamente',
  video: 'Contenido multimedia disponible próximamente',
  image: 'Contenido multimedia disponible próximamente',
  challenge: 'Reto disponible próximamente',
}

export function QuestionBody({ question, revealed, showCorrect = false }: Props) {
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
      {PLACEHOLDERS[question.type] && (
        <div role="note" className="question__placeholder">
          {PLACEHOLDERS[question.type]}
        </div>
      )}
      {revealed && (
        <div className="question__answer">
          <h3>Solución</h3>
          {question.type === 'choice' && (
            <p>Opción correcta: {question.options[question.correctIndex]}</p>
          )}
          {question.answer && <p>{question.answer}</p>}
        </div>
      )}
    </div>
  )
}
