import { beforeEach, describe, expect, it, vi } from 'vitest'
import { newDraftGame } from '../features/editor/draftOps'
import { BACKUP_KEY, DRAFTS_KEY, loadDrafts, saveDrafts, type DraftEntry } from './draftPersistence'

const entry = (title = 'A', updatedAt = 1): DraftEntry => ({
  game: { ...newDraftGame(), title },
  createdAt: 1,
  updatedAt,
})

describe('persistencia de borradores', () => {
  beforeEach(() => localStorage.clear())

  it('sin nada guardado devuelve una lista vacía sin problema', () => {
    expect(loadDrafts()).toStrictEqual({ drafts: [], problem: null })
  })

  it('guarda y recupera (ida y vuelta), incluso un borrador inválido', () => {
    const good = entry('A')
    const bad = entry('')
    expect(saveDrafts([good, bad])).toBe(true)
    const { drafts, problem } = loadDrafts()
    expect(problem).toBeNull()
    expect(drafts).toStrictEqual([good, bad])
  })

  it('JSON roto: lista vacía, aviso y copia del texto antes de escribir', () => {
    localStorage.setItem(DRAFTS_KEY, '{roto')
    const r = loadDrafts()
    expect(r.drafts).toStrictEqual([])
    expect(r.problem).toMatch(/no se han podido leer/i)
    expect(localStorage.getItem(BACKUP_KEY)).toBe('{roto')
    saveDrafts([entry()])
    expect(localStorage.getItem(BACKUP_KEY)).toBe('{roto')
  })

  it('versión desconocida: aviso y copia', () => {
    const raw = JSON.stringify({ version: 99, drafts: [entry()] })
    localStorage.setItem(DRAFTS_KEY, raw)
    const r = loadDrafts()
    expect(r.drafts).toStrictEqual([])
    expect(r.problem).toMatch(/versión/i)
    expect(localStorage.getItem(BACKUP_KEY)).toBe(raw)
  })

  it('omite las entradas ilegibles y las cuenta en el aviso', () => {
    const raw = JSON.stringify({
      version: 1,
      drafts: [entry('Buena'), { game: { id: 5 } }, null, { game: { id: 'x' }, createdAt: 'z' }],
    })
    localStorage.setItem(DRAFTS_KEY, raw)
    const r = loadDrafts()
    expect(r.drafts.map((d) => d.game.title)).toStrictEqual(['Buena'])
    expect(r.problem).toMatch(/3 partidas/)
    expect(localStorage.getItem(BACKUP_KEY)).toBe(raw)
  })

  it('un fallo de escritura devuelve false', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('lleno')
    })
    expect(saveDrafts([entry()])).toBe(false)
    spy.mockRestore()
  })

  it('un fallo de lectura devuelve lista vacía sin romper', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    expect(loadDrafts().drafts).toStrictEqual([])
    spy.mockRestore()
  })
})
