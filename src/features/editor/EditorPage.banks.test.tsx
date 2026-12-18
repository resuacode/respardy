import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buildCategory, buildGame } from '../../domain/__fixtures__/builders'
import { loadDrafts } from '../../store/draftPersistence'
import { renderEditor, resetEditor, seed } from './testUtils'

// Varias interacciones con user-event y bancos reales: el límite de 5 s es justo si la máquina va cargada
vi.setConfig({ testTimeout: 20_000 })

const placeholderGame = () =>
  buildGame({
    id: 'g1',
    title: 'Mi partida',
    rows: [100, 200, 300],
    categories: [
      buildCategory('p', [100, 200, 300], {
        name: 'Categoría 1',
        questions: [100, 200, 300].map((points) => ({ type: 'open' as const, points, prompt: '' })),
      }),
    ],
  })

describe('«Añadir desde un banco» en el editor', () => {
  beforeEach(() => resetEditor())

  it('añade una categoría del banco al borrador, retira el marcador y deja jugar', async () => {
    const user = userEvent.setup()
    seed(placeholderGame())
    renderEditor('/editor/g1')
    expect(screen.getByRole('button', { name: 'Jugar' })).toBeDisabled()

    const opener = screen.getByRole('button', { name: 'Añadir desde un banco' })
    await user.click(opener)
    await user.click(screen.getByRole('button', { name: 'Cultura general' }))
    const geo = screen.getByRole('group', { name: 'Geografía' })
    await user.click(within(geo).getByRole('checkbox', { name: 'Seleccionar toda la categoría' }))
    await user.click(screen.getByRole('button', { name: 'Añadir al borrador' }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(
      screen.getByRole('status', { name: 'Resultado de añadir desde un banco' }),
    ).toHaveTextContent('Añadida 1 categoría y 3 preguntas; se ha retirado 1 categoría vacía')
    expect(screen.getByRole('button', { name: 'Jugar' })).toBeEnabled()
    expect(opener).toHaveFocus()
    // se guarda con el borrador
    const saved = loadDrafts().drafts[0].game
    expect(saved.categories.map((c) => c.name)).toEqual(['Geografía'])
  })

  it('cerrar con Escape deja el borrador igual', async () => {
    const user = userEvent.setup()
    const game = seed(placeholderGame())
    renderEditor('/editor/g1')
    await user.click(screen.getByRole('button', { name: 'Añadir desde un banco' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(loadDrafts().drafts[0].game).toEqual(game)
  })
})

describe('«Guardar como banco» en el editor', () => {
  beforeEach(() => resetEditor())

  it('abre el diálogo, descarga y devuelve el foco con un aviso', async () => {
    const user = userEvent.setup()
    const create = vi.fn(() => 'blob:z')
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: vi.fn() })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    seed(buildGame({ id: 'g1', title: 'Mi partida' }))
    renderEditor('/editor/g1')
    const opener = screen.getByRole('button', { name: 'Guardar como banco' })
    await user.click(opener)
    await user.type(screen.getByRole('textbox', { name: 'Título del banco' }), 'Mi banco')
    await user.click(screen.getByRole('button', { name: 'Descargar banco' }))
    expect(click).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(
      screen.getByRole('status', { name: 'Resultado de añadir desde un banco' }),
    ).toHaveTextContent('Banco «Mi banco» guardado')
    expect(opener).toHaveFocus()
    click.mockRestore()
  })
})
