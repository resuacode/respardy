import { useState } from 'react'
import { Dialog } from '../../components/Dialog'
import type { Game, ValidationError } from '../../domain'
import { downloadFile, fileNameFor } from '../editor/exportImport'
import { exportBank } from './bankOps'

interface Props {
  game: Game
  onSaved: (message: string) => void
  onClose: () => void
}

/** Diálogo «Guardar como banco»: elige categorías del borrador y descarga un banco JSON. */
export function SaveBankDialog({ game, onSaved, onClose }: Props) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [chosen, setChosen] = useState(() => new Set(game.categories.map((_, i) => i)))
  const [errors, setErrors] = useState<ValidationError[]>([])

  const toggle = (i: number) => {
    const next = new Set(chosen)
    if (next.has(i)) next.delete(i)
    else next.add(i)
    setChosen(next)
  }

  const save = () => {
    if (chosen.size === 0) {
      setErrors([{ location: 'Categorías', message: 'Marca al menos una categoría', path: [] }])
      return
    }
    const result = exportBank(
      game,
      [...chosen].sort((a, b) => a - b),
      { title, description },
    )
    if (!result.ok) {
      setErrors(result.error)
      return
    }
    downloadFile(fileNameFor(result.value.title, 'banco'), JSON.stringify(result.value, null, 2))
    onSaved(`Banco «${result.value.title}» guardado`)
  }

  return (
    <Dialog title="Guardar como banco" onClose={onClose}>
      <p>Se descarga un archivo con las categorías marcadas. No se sube nada a ningún servidor.</p>
      <label className="bank__field">
        Título del banco
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="bank__field">
        Descripción (opcional)
        <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <fieldset className="bank__category">
        <legend>Categorías</legend>
        <ul>
          {game.categories.map((c, i) => (
            <li key={c.id}>
              <label>
                <input type="checkbox" checked={chosen.has(i)} onChange={() => toggle(i)} />{' '}
                {c.name}
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      {errors.length > 0 && (
        <div role="alert">
          <ul>
            {errors.map((e, i) => (
              <li key={i}>
                {e.location}: {e.message}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="dialog__actions">
        <button type="button" className="primary" onClick={save}>
          Descargar banco
        </button>
        <button type="button" onClick={onClose}>
          Cancelar
        </button>
      </div>
    </Dialog>
  )
}
