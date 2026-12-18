import { describe, expect, it } from 'vitest'
import { buildCategory, buildGame } from '../../domain/__fixtures__/builders'
import { MAX_BANK_CHARS, parseBank } from './bankImport'

const bank = () => ({
  schemaVersion: 1,
  id: 'b',
  title: 'Banco',
  categories: [buildCategory('a', [100, 200])],
})

describe('parseBank', () => {
  it('acepta un banco válido', () => {
    const r = parseBank(JSON.stringify(bank()))
    expect(r.ok && r.value.title).toBe('Banco')
  })

  it('rechaza lo que no es JSON', () => {
    const r = parseBank('{no')
    expect(!r.ok && r.error).toEqual([
      { location: 'Archivo', message: 'El archivo no es un JSON válido', path: [] },
    ])
  })

  it('rechaza archivos de más de 2 MiB', () => {
    expect(MAX_BANK_CHARS).toBe(2 * 1024 * 1024)
    const r = parseBank(' '.repeat(MAX_BANK_CHARS + 1))
    expect(!r.ok && r.error[0].message).toBe('El archivo es demasiado grande (máximo 2 MiB)')
  })

  it('rechaza una versión de esquema no soportada con un solo mensaje', () => {
    const r = parseBank(JSON.stringify({ ...bank(), schemaVersion: 7 }))
    expect(!r.ok && r.error).toHaveLength(1)
    expect(!r.ok && r.error[0].message).toContain('Versión de esquema no soportada')
  })

  it('lista todos los errores con su ubicación en español', () => {
    const b = bank()
    b.title = ''
    b.categories[0].questions[0] = {
      type: 'choice',
      points: 100,
      prompt: 'p',
      options: ['a'],
      correctIndex: 0,
    } as never
    const r = parseBank(JSON.stringify(b))
    expect(!r.ok && r.error.length).toBeGreaterThanOrEqual(2)
    expect(!r.ok && r.error.map((e) => e.location).join('|')).toContain('opciones')
  })

  it('explica que un archivo de partida no es un banco', () => {
    const r = parseBank(JSON.stringify(buildGame()))
    expect(!r.ok && r.error).toEqual([
      {
        location: 'Archivo',
        message:
          'Este archivo es una partida, no un banco. Impórtala con «Importar JSON» en la lista de partidas',
        path: [],
      },
    ])
  })
})
