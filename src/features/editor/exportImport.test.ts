import { describe, expect, it, vi } from 'vitest'
import { validateGame } from '../../domain'
import { buildGame } from '../../domain/__fixtures__/builders'
import { downloadFile, downloadGame, fileNameFor, parseImport, serializeGame } from './exportImport'
import sampleGame from './sampleGame.json'

describe('exportar', () => {
  it('serializa con sangría', () => {
    const g = buildGame()
    expect(serializeGame(g)).toBe(JSON.stringify(g, null, 2))
  })

  it('nombre de archivo a partir del título', () => {
    expect(fileNameFor('Cumpleaños de Lucía')).toBe('cumpleanos-de-lucia.json')
    expect(fileNameFor('  ¡¡¡  ')).toBe('partida.json')
  })

  it('downloadGame crea un enlace de descarga con el JSON', async () => {
    const create = vi.fn(() => 'blob:x')
    const revoke = vi.fn()
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    downloadGame(buildGame({ title: 'Mi partida' }))
    expect(click).toHaveBeenCalledOnce()
    const blob = (create.mock.calls[0] as unknown as [Blob])[0]
    expect(JSON.parse(await blob.text()).title).toBe('Mi partida')
    expect(revoke).toHaveBeenCalledWith('blob:x')
    click.mockRestore()
  })
})

describe('downloadFile', () => {
  it('descarga un texto con el nombre dado y revoca la URL', async () => {
    const create = vi.fn(() => 'blob:y')
    const revoke = vi.fn()
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke })
    let name = ''
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      name = this.download
    })
    downloadFile('banco.json', '{"a":1}')
    expect(name).toBe('banco.json')
    const blob = (create.mock.calls[0] as unknown as [Blob])[0]
    expect(await blob.text()).toBe('{"a":1}')
    expect(revoke).toHaveBeenCalledWith('blob:y')
    click.mockRestore()
  })
})

describe('importar', () => {
  it('una partida válida da el valor validado (con defaults)', () => {
    const g = buildGame()
    const { settings: _settings, ...sinAjustes } = g
    const r = parseImport(JSON.stringify(sinAjustes))
    expect(r.ok && r.value.settings).toStrictEqual({
      penalizeWrong: false,
      allowSteal: false,
      timerDefault: 30,
    })
  })

  it('ida y vuelta idéntica (SC-004)', () => {
    const original = validateGame(sampleGame)
    expect(original.ok).toBe(true)
    if (!original.ok) return
    const r = parseImport(serializeGame(original.value))
    expect(r).toStrictEqual({ ok: true, value: original.value })
  })

  it('texto que no es JSON', () => {
    const r = parseImport('{roto')
    expect(!r.ok && r.error).toStrictEqual([
      { location: 'Archivo', message: 'El archivo no es un JSON válido', path: [] },
    ])
  })

  it('demasiado grande', () => {
    const r = parseImport(' '.repeat(2 * 1024 * 1024 + 1))
    expect(!r.ok && r.error[0].message).toMatch(/demasiado grande/i)
  })

  it('devuelve todos los errores del dominio', () => {
    const r = parseImport(JSON.stringify({ ...buildGame(), title: '', teams: [] }))
    expect(!r.ok && r.error.length).toBeGreaterThanOrEqual(2)
  })
})
