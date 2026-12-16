import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { validateGame } from '../../domain'
import { useDraftStore } from '../../store/draftStore'
import { ConfirmDialog } from './ConfirmDialog'
import { downloadGame } from './exportImport'
import { usePlayLauncher } from './usePlayLauncher'
import './editor.css'

export function EditorListPage() {
  const navigate = useNavigate()
  const store = useDraftStore()
  const { loaded, drafts, loadProblem, saveFailed, importErrors, notice } = store
  const [toDelete, setToDelete] = useState<{ id: string; title: string } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const { launch, dialog } = usePlayLauncher()

  const load = store.load
  useEffect(() => load(), [load])

  if (!loaded) return null

  const onFile = async (file: File | undefined) => {
    if (!file) return
    store.importText(await file.text())
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <main className="editor">
      <h1>Editor de partidas</h1>
      <p>
        <Link to="/">Inicio</Link>
      </p>

      {loadProblem && <p role="status">{loadProblem}</p>}
      {notice && <p role="status">{notice}</p>}
      {saveFailed && (
        <p role="alert">
          No se están guardando los cambios en este navegador. Exporta tus partidas para no
          perderlas.
        </p>
      )}
      {importErrors.length > 0 && (
        <div role="alert">
          <h2>No se ha podido importar</h2>
          <ul>
            {importErrors.map((e, i) => (
              <li key={i}>
                {e.location}: {e.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="editor__actions">
        <button
          type="button"
          className="primary"
          onClick={() => navigate(`/editor/${store.create()}`)}
        >
          Nueva partida
        </button>
        <button type="button" onClick={() => fileRef.current?.click()}>
          Importar JSON
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          aria-label="Archivo JSON"
          className="visually-hidden"
          tabIndex={-1}
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
        <button type="button" onClick={() => store.importSample()}>
          Importar partida de muestra
        </button>
      </div>

      {drafts.length === 0 ? (
        <p>Aún no tienes partidas</p>
      ) : (
        <ul aria-label="Partidas guardadas" className="drafts">
          {drafts.map(({ game }) => {
            const result = validateGame(game)
            const count = result.ok ? 0 : result.error.length
            const title = game.title.trim() === '' ? 'Partida sin título' : game.title
            return (
              <li key={game.id}>
                <Link to={`/editor/${game.id}`} aria-label={`Editar ${title}`}>
                  {title}
                </Link>
                <span>
                  {game.categories.length}{' '}
                  {game.categories.length === 1 ? 'categoría' : 'categorías'}
                  {', '}
                  {game.teams.length} {game.teams.length === 1 ? 'equipo' : 'equipos'}
                  {' · '}
                  {count === 0 ? 'Válida' : `${count} ${count === 1 ? 'error' : 'errores'}`}
                </span>
                <button
                  type="button"
                  className="primary"
                  aria-label={`Jugar ${title}`}
                  disabled={count > 0}
                  onClick={() => launch(game)}
                >
                  Jugar
                </button>
                <button
                  type="button"
                  aria-label={`Duplicar ${title}`}
                  onClick={() => store.duplicate(game.id)}
                >
                  Duplicar
                </button>
                <button
                  type="button"
                  aria-label={`Exportar ${title}`}
                  onClick={() => downloadGame(game)}
                >
                  Exportar
                </button>
                <button
                  type="button"
                  aria-label={`Borrar ${title}`}
                  onClick={() => setToDelete({ id: game.id, title })}
                >
                  Borrar
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {toDelete && (
        <ConfirmDialog
          title={`¿Borrar «${toDelete.title}»?`}
          confirmLabel="Borrar"
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            store.remove(toDelete.id)
            setToDelete(null)
          }}
        >
          <p>Esta acción no se puede deshacer.</p>
        </ConfirmDialog>
      )}
      {dialog}
    </main>
  )
}
