/**
 * Valida los bancos de preguntas de banks/*.json.
 * Por ahora comprueba que cada archivo es JSON válido; la validación con el
 * esquema Zod del dominio se añade en la feature 004-question-banks.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = join(import.meta.dirname, '..', 'banks')
const files = readdirSync(dir).filter((f) => f.endsWith('.json'))
let errors = 0

for (const file of files) {
  try {
    JSON.parse(readFileSync(join(dir, file), 'utf8'))
    console.log(`✔ ${file}`)
  } catch (e) {
    errors++
    console.error(`✘ ${file}: ${(e as Error).message}`)
  }
}

console.log(`${files.length} banco(s) revisado(s), ${errors} con errores.`)
process.exit(errors ? 1 : 0)
