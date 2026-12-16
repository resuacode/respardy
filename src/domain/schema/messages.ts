import type { z } from 'zod'

export interface ValidationError {
  /** Ubicación legible: "Categoría 2 «Música» › pregunta de 300 › opciones". */
  location: string
  /** Qué falla, en español. */
  message: string
  /** Ruta técnica, para resaltar el campo en el editor. */
  path: (string | number)[]
}

type Path = (string | number)[]
type Ctx = 'root' | 'category' | 'question' | 'media' | 'team' | 'settings'

const LABELS: Record<Ctx, Record<string, string>> = {
  root: {
    schemaVersion: 'Versión de esquema',
    id: 'Identificador',
    title: 'Título',
    description: 'Descripción',
    rows: 'Filas',
    categories: 'Categorías',
    teams: 'Equipos',
    settings: 'Ajustes',
  },
  category: { id: 'identificador', name: 'nombre', mode: 'modo', questions: 'preguntas' },
  question: {
    type: 'tipo',
    points: 'puntuación',
    prompt: 'enunciado',
    answer: 'respuesta',
    timeLimit: 'tiempo límite',
    options: 'opciones',
    correctIndex: 'opción correcta',
    media: 'fragmento',
    revealSteps: 'pasos de revelado',
    src: 'imagen',
    kind: 'tipo de reto',
    secret: 'secreto',
  },
  media: {
    kind: 'origen',
    videoId: 'vídeo de YouTube',
    src: 'archivo',
    start: 'inicio',
    end: 'fin',
  },
  team: { id: 'identificador', name: 'nombre', color: 'color', members: 'miembros' },
  settings: {
    penalizeWrong: 'penalizar fallos',
    allowSteal: 'permitir robo',
    timerDefault: 'tiempo por defecto',
  },
}

const ITEM: Record<string, string> = {
  rows: 'valor',
  options: 'opción',
  members: 'miembro',
  revealSteps: 'paso',
}

const asRecord = (v: unknown): Record<string, unknown> | undefined =>
  v !== null && typeof v === 'object' ? (v as Record<string, unknown>) : undefined

const displayName = (v: unknown): string => {
  const name = asRecord(v)?.name
  return typeof name === 'string' && name.trim() ? ` «${name.trim()}»` : ''
}

/** Traduce una ruta técnica a una ubicación legible usando los datos de entrada. */
export function formatLocation(path: Path, input: unknown, rootLabel = 'Partida'): string {
  const parts: string[] = []
  let ctx: Ctx = 'root'
  let node: unknown = input
  for (let i = 0; i < path.length; i++) {
    const key = path[i]
    const next = path[i + 1]
    const container = asRecord(node)?.[key]
    if (typeof next === 'number' && Array.isArray(container)) {
      const item = container[next]
      if (key === 'categories') {
        parts.push(`Categoría ${next + 1}${displayName(item)}`)
        ctx = 'category'
      } else if (key === 'teams') {
        parts.push(`Equipo ${next + 1}${displayName(item)}`)
        ctx = 'team'
      } else if (key === 'questions') {
        const points = asRecord(item)?.points
        parts.push(typeof points === 'number' ? `pregunta de ${points}` : `pregunta ${next + 1}`)
        ctx = 'question'
      } else {
        // En la raíz se conserva el nombre de la lista ("Filas › valor 1")
        if (ctx === 'root') parts.push(LABELS.root[String(key)] ?? String(key))
        parts.push(`${ITEM[key] ?? String(key)} ${next + 1}`)
      }
      node = item
      i++
      continue
    }
    parts.push(LABELS[ctx][String(key)] ?? String(key))
    if (key === 'settings') ctx = 'settings'
    if (key === 'media') ctx = 'media'
    node = container
  }
  return parts.length ? parts.join(' › ') : rootLabel
}

/** Valor de la entrada en una ruta (Zod 4 no incluye la entrada en los issues). */
const valueAt = (input: unknown, path: Path): unknown =>
  path.reduce<unknown>((node, key) => asRecord(node)?.[key], input)

const TYPE_NAMES: Record<string, string> = {
  string: 'un texto',
  number: 'un número',
  int: 'un número entero',
  boolean: 'sí o no',
  array: 'una lista',
  object: 'un objeto',
}

/** Mensaje en español para un issue de Zod (los custom ya vienen en español). */
export function formatMessage(issue: z.core.$ZodIssue, value: unknown): string {
  const last = issue.path[issue.path.length - 1]
  switch (issue.code) {
    case 'invalid_type':
      if (value === undefined) return 'Campo obligatorio'
      if (issue.expected === 'int') return 'Debe ser un número entero'
      return `Debe ser ${TYPE_NAMES[issue.expected] ?? issue.expected}`
    case 'too_small':
      if (issue.origin === 'string') return 'No puede estar vacío'
      if (issue.origin === 'array') return `Debe tener al menos ${issue.minimum} elementos`
      return issue.inclusive
        ? `Debe ser mayor o igual que ${issue.minimum}`
        : `Debe ser mayor que ${issue.minimum}`
    case 'too_big':
      // Solo las listas tienen máximo en los esquemas actuales
      return `Debe tener como máximo ${issue.maximum} elementos`
    case 'invalid_format':
      // Formatos con patrón: color de equipo y código de vídeo de YouTube
      return last === 'color'
        ? 'Debe ser un color hexadecimal (#rgb o #rrggbb)'
        : 'Debe ser un código de vídeo de YouTube de 11 caracteres'
    case 'invalid_value':
      return `Valor no válido (se admite: ${issue.values.map(String).join(', ')})`
    case 'invalid_union':
      return 'Tipo no reconocido'
    default:
      return issue.message
  }
}

export function formatIssues(
  issues: readonly z.core.$ZodIssue[],
  input: unknown,
  rootLabel?: string,
): ValidationError[] {
  return issues.map((issue) => {
    const path = issue.path.filter((p): p is string | number => typeof p !== 'symbol')
    return {
      location: formatLocation(path, input, rootLabel),
      message: formatMessage(issue, valueAt(input, path)),
      path,
    }
  })
}
