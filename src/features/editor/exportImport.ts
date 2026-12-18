import { validateGame, type Game, type Result, type ValidationError } from '../../domain'

export const MAX_IMPORT_CHARS = 2 * 1024 * 1024

export const serializeGame = (game: Game): string => JSON.stringify(game, null, 2)

export function fileNameFor(title: string, fallback = 'partida'): string {
  const slug = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${slug || fallback}.json`
}

/** Descarga un texto como archivo JSON con el nombre dado. */
export function downloadFile(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/** Descarga la partida como archivo JSON. */
export const downloadGame = (game: Game): void =>
  downloadFile(fileNameFor(game.title), serializeGame(game))

const fileError = (message: string): ValidationError[] => [
  { location: 'Archivo', message, path: [] },
]

/** Lee el texto de un archivo importado y lo valida con el motor (sin reglas propias). */
export function parseImport(text: string): Result<Game, ValidationError[]> {
  if (text.length > MAX_IMPORT_CHARS) {
    return { ok: false, error: fileError('El archivo es demasiado grande (máximo 2 MiB)') }
  }
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, error: fileError('El archivo no es un JSON válido') }
  }
  return validateGame(data)
}
