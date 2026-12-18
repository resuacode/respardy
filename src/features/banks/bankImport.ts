import { validateBank, type Bank, type Result, type ValidationError } from '../../domain'

export const MAX_BANK_CHARS = 2 * 1024 * 1024

const fileError = (message: string): Result<Bank, ValidationError[]> => ({
  ok: false,
  error: [{ location: 'Archivo', message, path: [] }],
})

/** Lee el texto de un archivo de banco y lo valida con el dominio, con mensajes en español. */
export function parseBank(text: string): Result<Bank, ValidationError[]> {
  if (text.length > MAX_BANK_CHARS)
    return fileError('El archivo es demasiado grande (máximo 2 MiB)')
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return fileError('El archivo no es un JSON válido')
  }
  if (data !== null && typeof data === 'object' && !Array.isArray(data)) {
    if ('rows' in data || 'teams' in data) {
      return fileError(
        'Este archivo es una partida, no un banco. Impórtala con «Importar JSON» en la lista de partidas',
      )
    }
  }
  return validateBank(data)
}
