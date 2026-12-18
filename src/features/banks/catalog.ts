import { validateBank, type Bank } from '../../domain'

const fileName = (path: string) => path.split('/').pop() ?? path

/** Valida los archivos de banco empaquetados; descarta y describe los que no son válidos. */
export function loadIncludedBanks(files: Record<string, unknown>): {
  banks: Bank[]
  problems: string[]
} {
  const banks: Bank[] = []
  const problems: string[] = []
  for (const [path, data] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    const result = validateBank(data)
    if (!result.ok) {
      const first = result.error[0]
      problems.push(`${fileName(path)}: ${first.location}: ${first.message}`)
    } else if (banks.some((b) => b.id === result.value.id)) {
      problems.push(`${fileName(path)}: el identificador «${result.value.id}» está repetido`)
    } else {
      banks.push(result.value)
    }
  }
  return { banks, problems }
}

const loaded = loadIncludedBanks(
  import.meta.glob('../../../banks/*.json', { eager: true, import: 'default' }),
)

/** Bancos de `banks/*.json`, empaquetados en el build (funcionan sin conexión). */
export const includedBanks: Bank[] = loaded.banks
export const includedProblems: string[] = loaded.problems
