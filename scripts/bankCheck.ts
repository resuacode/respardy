import { validateBank } from '../src/domain'

export interface CheckContext {
  /** ¿Existe en `public/` el medio de archivo (ruta relativa a la base, p. ej. `media/a.wav`)? */
  exists: (mediaSrc: string) => boolean
  seenIds: Set<string>
}

export const MAX_BANKS_BYTES = 250 * 1024

export function totalSizeWarning(bytes: number): string | null {
  return bytes > MAX_BANKS_BYTES
    ? `Aviso: los bancos suman ${Math.round(bytes / 1024)} KiB (más de 250 KiB): conviene cargarlos bajo demanda (research R2)`
    : null
}

const fail = (file: string, messages: string[]) => ({
  ok: false,
  lines: messages.map((m) => `✘ ${file}: ${m}`),
})

/** Valida un archivo de banco incluido: esquema del dominio, nombre, id único y medios. */
export function checkBank(file: string, text: string, ctx: CheckContext) {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return fail(file, ['el archivo no es un JSON válido'])
  }
  const result = validateBank(data)
  if (!result.ok)
    return fail(
      file,
      result.error.map((e) => `${e.location}: ${e.message}`),
    )

  const bank = result.value
  const problems: string[] = []
  if (file !== `${bank.id}.json`) {
    problems.push(`el nombre del archivo debe ser «${bank.id}.json» (el identificador del banco)`)
  }
  if (ctx.seenIds.has(bank.id)) problems.push(`el identificador «${bank.id}» está repetido`)
  ctx.seenIds.add(bank.id)

  for (const category of bank.categories) {
    for (const q of category.questions) {
      const where = `Categoría «${category.name}» › pregunta de ${q.points}`
      let src: string | undefined
      if (q.type === 'image') src = q.src
      else if (q.type === 'audio' || q.type === 'video') {
        if (q.media.kind === 'youtube') {
          problems.push(
            `${where}: los bancos incluidos no pueden usar YouTube (deben funcionar sin conexión)`,
          )
        } else src = q.media.src
      }
      if (src === undefined) continue
      if (/^https?:\/\//.test(src)) {
        problems.push(`${where}: «${src}» es una URL externa (deben funcionar sin conexión)`)
        continue
      }
      const path = src.replace(/^\/+/, '')
      if (path.split('/').pop()?.startsWith('prueba-')) {
        problems.push(`${where}: «${src}» es un medio de prueba (prueba-*), no válido en un banco`)
      } else if (!ctx.exists(path)) {
        problems.push(`${where}: no existe el medio «${src}» en public/`)
      }
    }
  }
  return problems.length > 0 ? fail(file, problems) : { ok: true, lines: [`✔ ${file}`] }
}
