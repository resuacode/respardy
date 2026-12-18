import { create } from 'zustand'
import type { Bank, ValidationError } from '../../domain'
import { parseBank } from './bankImport'

/** Bancos importados: solo en memoria, sin persistencia (duran hasta recargar la página). */
interface BankStore {
  imported: Bank[]
  importErrors: ValidationError[]
  notice: string | null
  importText: (text: string) => boolean
  dismiss: () => void
}

export const useBankStore = create<BankStore>((set, get) => ({
  imported: [],
  importErrors: [],
  notice: null,

  importText: (text) => {
    const result = parseBank(text)
    if (!result.ok) {
      set({ importErrors: result.error, notice: null })
      return false
    }
    const bank = result.value
    set({
      imported: [...get().imported.filter((b) => b.id !== bank.id), bank],
      importErrors: [],
      notice: `Banco «${bank.title}» importado`,
    })
    return true
  },

  dismiss: () => set({ importErrors: [], notice: null }),
}))
