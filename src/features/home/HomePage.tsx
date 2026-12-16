import { Link } from 'react-router-dom'

export function HomePage() {
  return (
    <main className="home">
      <h1>Respardy</h1>
      <p>Crea y juega partidas de preguntas por equipos.</p>
      <Link to="/editor">Editor de partidas</Link>
      <Link to="/jugar">Jugar</Link>
    </main>
  )
}
