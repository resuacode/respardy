import { useState } from 'react'
import { Dialog } from '../../components/Dialog'
import type { Bank, Game } from '../../domain'
import {
  addFromBank,
  countQuestions,
  describeReport,
  type Selection,
  type TooManyQuestions,
} from './bankOps'
import { BankDetail } from './BankDetail'
import { useBankStore } from './bankStore'
import { includedBanks } from './catalog'

interface Props {
  game: Game
  onAdd: (game: Game, message: string) => void
  onClose: () => void
}

interface Entry {
  key: string
  bank: Bank
  imported: boolean
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

const tooMany = ({ category, selected, max }: TooManyQuestions) =>
  `La partida tiene ${max} filas: marca como máximo ${max} preguntas de «${category}» (has marcado ${selected})`

function toSelection(selected: Set<string>): Selection[] {
  const byCategory = new Map<number, number[]>()
  for (const key of selected) {
    const [c, q] = key.split(':').map(Number)
    byCategory.set(c, [...(byCategory.get(c) ?? []), q])
  }
  return [...byCategory].map(([categoryIndex, questionIndexes]) => ({
    categoryIndex,
    questionIndexes,
  }))
}

/** Diálogo «Añadir desde un banco»: lista de bancos → detalle con casillas → añadir al borrador. */
export function BankPicker({ game, onAdd, onClose }: Props) {
  const imported = useBankStore((s) => s.imported)
  const [open, setOpen] = useState<string | null>(null)
  const [selected, setSelected] = useState(new Set<string>())
  const [errors, setErrors] = useState<string[]>([])

  const entries: Entry[] = [
    ...includedBanks.map((bank) => ({ key: `incluido:${bank.id}`, bank, imported: false })),
    ...imported.map((bank) => ({ key: `importado:${bank.id}`, bank, imported: true })),
  ]
  const current = entries.find((e) => e.key === open)

  const back = () => {
    setOpen(null)
    setSelected(new Set())
    setErrors([])
  }

  const add = () => {
    if (!current) return
    const result = addFromBank(game, current.bank, toSelection(selected))
    if (result.ok) onAdd(result.game, describeReport(result.report))
    else setErrors(result.errors.map(tooMany))
  }

  return (
    <Dialog title="Añadir desde un banco" onClose={onClose}>
      {!current ? (
        <>
          <ul aria-label="Bancos disponibles" className="bank__list">
            {entries.map(({ key, bank, imported: isImported }) => (
              <li key={key}>
                <button type="button" onClick={() => setOpen(key)}>
                  {bank.title}
                </button>
                {isImported && <span className="bank__badge">Importado</span>}
                {bank.description && <p>{bank.description}</p>}
                <p>
                  {plural(bank.categories.length, 'categoría', 'categorías')} ·{' '}
                  {plural(countQuestions(bank), 'pregunta', 'preguntas')}
                </p>
              </li>
            ))}
          </ul>
          <div className="dialog__actions">
            <button type="button" onClick={onClose}>
              Cerrar
            </button>
          </div>
        </>
      ) : (
        <>
          <h3>{current.bank.title}</h3>
          <BankDetail
            bank={current.bank}
            selected={selected}
            onChange={(next) => {
              setSelected(next)
              setErrors([])
            }}
          />
          {errors.length > 0 && (
            <div role="alert">
              <ul>
                {errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="dialog__actions">
            <button type="button" onClick={back}>
              Volver a los bancos
            </button>
            <button type="button" className="primary" disabled={selected.size === 0} onClick={add}>
              Añadir al borrador
            </button>
            <button type="button" onClick={onClose}>
              Cerrar
            </button>
          </div>
        </>
      )}
    </Dialog>
  )
}
