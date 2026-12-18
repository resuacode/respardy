import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { validateBank } from '../../domain'
import { buildCategory, buildGame, buildQuestion } from '../../domain/__fixtures__/builders'
import * as exportImport from '../editor/exportImport'
import { SaveBankDialog } from './SaveBankDialog'

// Varias interacciones con user-event y bancos reales: el límite de 5 s es justo si la máquina va cargada
vi.setConfig({ testTimeout: 20_000 })

const game = () =>
  buildGame({
    rows: [100, 200],
    categories: [
      buildCategory('c1', [100, 200], { name: 'Geografía' }),
      buildCategory('c2', [100, 200], { name: 'Cine' }),
    ],
  })

let download: ReturnType<typeof vi.spyOn>
beforeEach(() => {
  download = vi.spyOn(exportImport, 'downloadFile').mockImplementation(() => {})
})

function setup(g = game()) {
  const onSaved = vi.fn()
  const onClose = vi.fn()
  render(<SaveBankDialog game={g} onSaved={onSaved} onClose={onClose} />)
  return { user: userEvent.setup(), onSaved, onClose }
}

afterEach(() => download.mockRestore())

describe('SaveBankDialog', () => {
  it('pide título y descripción y ofrece todas las categorías marcadas', () => {
    setup()
    expect(screen.getByRole('dialog', { name: 'Guardar como banco' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Título del banco' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Descripción (opcional)' })).toBeInTheDocument()
    const group = screen.getByRole('group', { name: 'Categorías' })
    const boxes = within(group).getAllByRole('checkbox')
    expect(boxes.map((b) => (b as HTMLInputElement).labels?.[0].textContent?.trim())).toEqual([
      'Geografía',
      'Cine',
    ])
    for (const b of boxes) expect(b).toBeChecked()
  })

  it('descarga un banco válido solo con las categorías marcadas y avisa', async () => {
    const { user, onSaved } = setup()
    await user.type(screen.getByRole('textbox', { name: 'Título del banco' }), 'Mi banco')
    await user.click(screen.getByRole('checkbox', { name: 'Cine' }))
    await user.click(screen.getByRole('button', { name: 'Descargar banco' }))
    expect(download).toHaveBeenCalledOnce()
    const [name, text] = download.mock.calls[0] as [string, string]
    expect(name).toBe('mi-banco.json')
    const bank = JSON.parse(text)
    expect(validateBank(bank).ok).toBe(true)
    expect(bank.categories.map((c: { name: string }) => c.name)).toEqual(['Geografía'])
    expect(bank).not.toHaveProperty('teams')
    expect(onSaved).toHaveBeenCalledWith('Banco «Mi banco» guardado')
  })

  it('usa «banco.json» si el título no da nombre de archivo', async () => {
    const { user } = setup()
    await user.type(screen.getByRole('textbox', { name: 'Título del banco' }), '¡¡¡')
    await user.click(screen.getByRole('button', { name: 'Descargar banco' }))
    expect(download.mock.calls[0][0]).toBe('banco.json')
  })

  it('sin título indica qué falta y no descarga', async () => {
    const { user, onSaved } = setup()
    await user.click(screen.getByRole('button', { name: 'Descargar banco' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Título')
    expect(download).not.toHaveBeenCalled()
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('sin categorías marcadas lo dice y no descarga', async () => {
    const { user } = setup()
    await user.type(screen.getByRole('textbox', { name: 'Título del banco' }), 'X')
    await user.click(screen.getByRole('checkbox', { name: 'Geografía' }))
    await user.click(screen.getByRole('checkbox', { name: 'Cine' }))
    await user.click(screen.getByRole('button', { name: 'Descargar banco' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Marca al menos una categoría')
    expect(download).not.toHaveBeenCalled()
  })

  it('con preguntas inválidas muestra los errores en español y no descarga', async () => {
    const g = game()
    g.categories[0].questions[0] = buildQuestion(100, { prompt: '' })
    const { user } = setup(g)
    await user.type(screen.getByRole('textbox', { name: 'Título del banco' }), 'X')
    await user.click(screen.getByRole('button', { name: 'Descargar banco' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Geografía')
    expect(download).not.toHaveBeenCalled()
  })

  it('Cancelar cierra sin descargar', async () => {
    const { user, onClose } = setup()
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onClose).toHaveBeenCalled()
    expect(download).not.toHaveBeenCalled()
  })
})
