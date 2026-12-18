import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buildCategory, buildGame } from '../../domain/__fixtures__/builders'
import { useBankStore } from './bankStore'

const bank = (id: string, title = id) =>
  JSON.stringify({ schemaVersion: 1, id, title, categories: [buildCategory('c', [100])] })

beforeEach(() => useBankStore.setState({ imported: [], importErrors: [], notice: null }))

describe('useBankStore', () => {
  it('importa un banco válido y avisa', () => {
    expect(useBankStore.getState().importText(bank('mio', 'Mi banco'))).toBe(true)
    const s = useBankStore.getState()
    expect(s.imported.map((b) => b.id)).toEqual(['mio'])
    expect(s.importErrors).toEqual([])
    expect(s.notice).toBe('Banco «Mi banco» importado')
  })

  it('el mismo id sustituye al importado anterior', () => {
    const { importText } = useBankStore.getState()
    importText(bank('mio', 'Uno'))
    importText(bank('mio', 'Dos'))
    expect(useBankStore.getState().imported.map((b) => b.title)).toEqual(['Dos'])
  })

  it('un archivo inválido deja la lista como estaba y guarda los errores', () => {
    useBankStore.getState().importText(bank('mio'))
    expect(useBankStore.getState().importText(JSON.stringify(buildGame()))).toBe(false)
    const s = useBankStore.getState()
    expect(s.imported).toHaveLength(1)
    expect(s.importErrors[0].message).toContain('es una partida')
    expect(s.notice).toBeNull()
  })

  it('dismiss limpia errores y aviso', () => {
    useBankStore.getState().importText('{')
    useBankStore.getState().dismiss()
    expect(useBankStore.getState().importErrors).toEqual([])
  })

  it('no escribe en el almacenamiento local', () => {
    const set = vi.spyOn(Storage.prototype, 'setItem')
    useBankStore.getState().importText(bank('mio'))
    expect(set).not.toHaveBeenCalled()
    set.mockRestore()
  })
})
