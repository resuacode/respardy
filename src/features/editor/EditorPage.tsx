import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BankPicker } from '../banks/BankPicker'
import { SaveBankDialog } from '../banks/SaveBankDialog'
import { validateGame } from '../../domain'
import { alignQuestionsToRows, setTitle } from './draftOps'
import { useDraftStore } from '../../store/draftStore'
import { CategoriesEditor } from './CategoryEditor'
import { ConfirmDialog } from './ConfirmDialog'
import { groupErrors } from './errorAnchors'
import { ErrorSummary } from './ErrorSummary'
import { downloadGame } from './exportImport'
import { Field } from './Field'
import { RowsEditor } from './RowsEditor'
import { SettingsEditor } from './SettingsEditor'
import { TeamsEditor } from './TeamsEditor'
import type { Ask } from './types'
import { usePlayLauncher } from './usePlayLauncher'
import './editor.css'

export function EditorPage() {
  const { id = '' } = useParams()
  const { loaded, drafts, load, update, saveFailed, loadProblem } = useDraftStore()
  const [confirm, setConfirm] = useState<Parameters<Ask>[0] | null>(null)
  const [bankOpen, setBankOpen] = useState(false)
  const [saveOpen, setSaveOpen] = useState(false)
  const [bankNotice, setBankNotice] = useState('')
  const { launch, dialog } = usePlayLauncher()

  useEffect(() => load(), [load])

  const entry = drafts.find((d) => d.game.id === id)
  const game = useMemo(() => (entry ? alignQuestionsToRows(entry.game) : undefined), [entry])
  const errorList = useMemo(() => {
    if (!game) return []
    const result = validateGame(game)
    return result.ok ? [] : result.error
  }, [game])
  const errors = useMemo(() => groupErrors(errorList), [errorList])

  if (!loaded) return null
  if (!game) {
    return (
      <main className="editor">
        <p>No se encuentra esta partida</p>
        <Link to="/editor">Volver a la lista</Link>
      </main>
    )
  }

  const onChange = (next: typeof game) => update(id, next)
  const invalid = errorList.length > 0
  const common = { game, onChange, errors, ask: setConfirm as Ask }

  return (
    <main className="editor">
      <header className="editor__header">
        <Link to="/editor">Volver a la lista</Link>
        <h1>{game.title.trim() === '' ? 'Partida sin título' : game.title}</h1>
        <div className="editor__actions">
          <button
            type="button"
            className="primary"
            disabled={invalid}
            aria-describedby={invalid ? 'f-summary-hint' : undefined}
            onClick={() => launch(game)}
          >
            Jugar
          </button>
          <button type="button" onClick={() => downloadGame(game)}>
            Exportar
          </button>
        </div>
        {invalid && (
          <p id="f-summary-hint" className="hint">
            Corrige los errores para poder jugar
          </p>
        )}
        <p role="status" aria-label="Estado de guardado">
          {saveFailed ? '' : 'Guardado'}
        </p>
        {loadProblem && <p role="status">{loadProblem}</p>}
        {saveFailed && (
          <div role="alert">
            <p>
              No se están guardando los cambios en este navegador. Exporta la partida para no
              perderla.
            </p>
            <button type="button" onClick={() => downloadGame(game)}>
              Exportar
            </button>
          </div>
        )}
      </header>

      <ErrorSummary errors={errorList} />

      <div className="editor__actions" role="group" aria-label="Bancos de preguntas">
        <button type="button" onClick={() => setBankOpen(true)}>
          Añadir desde un banco
        </button>
        <button type="button" onClick={() => setSaveOpen(true)}>
          Guardar como banco
        </button>
      </div>
      <p role="status" aria-label="Resultado de añadir desde un banco">
        {bankNotice}
      </p>

      <form onSubmit={(e) => e.preventDefault()} aria-label="Editor de la partida">
        <Field path={['title']} label="Título" errors={errors}>
          {(p) => (
            <input
              {...p}
              type="text"
              value={game.title}
              onChange={(e) => onChange(setTitle(game, e.target.value))}
            />
          )}
        </Field>
        <RowsEditor {...common} />
        <TeamsEditor {...common} />
        <SettingsEditor {...common} />
        <CategoriesEditor {...common} />
      </form>

      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          confirmLabel={confirm.confirmLabel}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            confirm.onConfirm()
            setConfirm(null)
          }}
        />
      )}
      {bankOpen && (
        <BankPicker
          game={game}
          onClose={() => setBankOpen(false)}
          onAdd={(next, message) => {
            onChange(next)
            setBankNotice(message)
            setBankOpen(false)
          }}
        />
      )}
      {saveOpen && (
        <SaveBankDialog
          game={game}
          onClose={() => setSaveOpen(false)}
          onSaved={(message) => {
            setBankNotice(message)
            setSaveOpen(false)
          }}
        />
      )}
      {dialog}
    </main>
  )
}
