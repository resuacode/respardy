# Contrato: API pura del módulo `src/features/banks`

Sin React, sin DOM, sin `localStorage`.

```ts
// bankOps.ts
export function addFromBank(game: Game, bank: Bank, selection: Selection): AddResult
export function exportBank(game: Game, categoryIndexes: number[], meta: { title: string; description?: string }): Result<Bank, ValidationError[]>
export function describeReport(report: AddReport): string        // texto del aviso en español
export function countQuestions(bank: Bank): number

// bankImport.ts
export const MAX_BANK_CHARS: number                               // 2 MiB, igual que las partidas
export function parseBank(text: string): Result<Bank, ValidationError[]>

// catalog.ts
export function loadIncludedBanks(files: Record<string, unknown>): { banks: Bank[]; problems: string[] }
export const includedBanks: Bank[]                                // resultado sobre import.meta.glob

// scripts/bankCheck.ts
export function checkBank(file: string, text: string, ctx: { exists: (mediaSrc: string) => boolean; seenIds: Set<string> }): { ok: boolean; lines: string[] }
```

## Invariantes de `addFromBank`

1. No muta `game` ni `bank` (resultado nuevo; ningún objeto del banco compartido).
2. Si `ok`, `validateGame(result.game)` solo falla por las preguntas de relleno vacías (`filled`), nunca por nombres, ids, valores ni filas.
3. `questions[i].points === game.rows[i]` en cada categoría añadida.
4. Los ids de categoría son nuevos y distintos entre sí y de los del borrador.
5. `ok: false` ⇒ el borrador no cambia (el llamador no tiene nada que aplicar).

## Mensajes (español)

- Exceso: `La partida tiene {max} filas: marca como máximo {max} preguntas de «{category}» (has marcado {selected})`.
- Aviso al añadir: `Añadidas {c} categorías y {q} preguntas` (+ `; {f} por completar` / `; renombrada «A» a «B»` / `; se ha retirado {n} categoría vacía`), con concordancia singular/plural.
- Partida en vez de banco: `Este archivo es una partida, no un banco. Impórtala con «Importar JSON» en la lista de partidas`.
- Demasiado grande / no JSON: los mismos textos que `parseImport` de la 003.
