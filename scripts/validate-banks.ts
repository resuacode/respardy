/**
 * Valida los bancos de preguntas de banks/*.json con las mismas reglas que la aplicación
 * (validateBank del dominio) más las propias de los bancos incluidos (ver bankCheck.ts).
 * Sale con código 1 si algún banco no es válido.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { checkBank, totalSizeWarning } from './bankCheck.ts'

const root = join(import.meta.dirname, '..')
const dir = join(root, 'banks')
const files = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .sort()
const seenIds = new Set<string>()
const exists = (src: string) => existsSync(join(root, 'public', src))
let errors = 0
let bytes = 0

for (const file of files) {
  const path = join(dir, file)
  bytes += statSync(path).size
  const result = checkBank(file, readFileSync(path, 'utf8'), { exists, seenIds })
  if (!result.ok) errors++
  for (const line of result.lines) (result.ok ? console.log : console.error)(line)
}

const warning = totalSizeWarning(bytes)
if (warning) console.warn(warning)
console.log(`${files.length} banco(s) revisado(s), ${errors} con errores.`)
process.exit(errors ? 1 : 0)
