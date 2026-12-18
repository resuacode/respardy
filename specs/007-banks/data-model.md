# Data Model: Bancos de preguntas (007)

No hay esquemas nuevos de dominio. Todo lo persistente es el JSON de banco existente.

## Bank (dominio, sin cambios)

`{ schemaVersion: 1, id, title, description?, categories: Category[≥1] }`. `Category` y `Question` son los de las partidas. Reglas heredadas: puntuaciones únicas dentro de una categoría; opciones 2–6; pasos de audio crecientes; etc.

## AvailableBank (en memoria, módulo banks)

| Campo    | Tipo                       | Notas                                                   |
| -------- | -------------------------- | ------------------------------------------------------- |
| `key`    | `string`                   | `incluido:<id>` o `importado:<id>`; identifica en la UI |
| `origin` | `'included' \| 'imported'` | determina la etiqueta «Importado»                       |
| `bank`   | `Bank`                     | ya validado                                             |

Derivados para la lista: nº de categorías y de preguntas.

## Selection

`{ categoryIndex: number; questionIndexes: number[] }[]`: índices en `bank.categories[categoryIndex].questions`. Una categoría entera = todos sus índices. Se ignoran entradas sin preguntas.

## AddResult

```ts
type AddResult =
  { ok: true; game: Game; report: AddReport } | { ok: false; errors: TooManyQuestions[] }

interface AddReport {
  categories: number // categorías añadidas
  questions: number // preguntas copiadas del banco
  filled: number // abiertas vacías de relleno (a completar)
  renamed: { from: string; to: string }[]
  removedPlaceholders: number // categorías marcador retiradas
}
interface TooManyQuestions {
  category: string
  selected: number
  max: number
}
```

## ExportInput / ExportResult

Entrada: `game`, índices de categorías, `title`, `description?`. Salida: `Result<Bank, ValidationError[]>` (errores en español; título vacío o ninguna categoría → errores de «Banco»). El banco exportado: `id` = `newId('b')`, categorías clonadas con sus ids y `mode`, sin equipos, filas ni ajustes.

## Estado del store de bancos (memoria, sin persist)

`imported: Bank[]`, `importErrors: ValidationError[]`, `notice: string | null`. Acciones: `importText(text)`, `dismiss()`. Se reinicia al recargar la página.

## Transiciones del diálogo (UI local)

`closed → list → detail(bankKey) → (add ok) closed + aviso | (add error) detail + alerta`; `list → import → list`. Cerrar con Escape en cualquier estado → `closed` sin cambios.
