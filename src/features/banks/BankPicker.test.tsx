import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buildCategory, buildGame } from '../../domain/__fixtures__/builders'
import { useBankStore } from './bankStore'
import { BankPicker } from './BankPicker'

// Varias interacciones con user-event y bancos reales: el límite de 5 s es justo si la máquina va cargada
vi.setConfig({ testTimeout: 20_000 })

const game = (rows = [100, 200, 300]) => buildGame({ rows, categories: [buildCategory('x', rows)] })

beforeEach(() => useBankStore.setState({ imported: [], importErrors: [], notice: null }))

function setup(g = game()) {
  const onAdd = vi.fn()
  const onClose = vi.fn()
  render(<BankPicker game={g} onAdd={onAdd} onClose={onClose} />)
  return { onAdd, onClose, user: userEvent.setup() }
}

describe('BankPicker — lista', () => {
  it('lista los bancos incluidos con título, descripción y recuentos', () => {
    setup()
    const list = screen.getByRole('list', { name: 'Bancos disponibles' })
    const items = within(list).getAllByRole('listitem')
    expect(items.length).toBeGreaterThanOrEqual(2)
    expect(within(list).getByRole('button', { name: 'Cultura general' })).toBeInTheDocument()
    expect(within(list).getByRole('button', { name: 'Fiesta multimedia' })).toBeInTheDocument()
    expect(within(items[0]).getByText(/\d+ categorías · \d+ preguntas/)).toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Añadir desde un banco' })).toBeInTheDocument()
  })

  it('marca los bancos importados con la etiqueta «Importado»', () => {
    useBankStore.getState().importText(
      JSON.stringify({
        schemaVersion: 1,
        id: 'mio',
        title: 'Mi banco',
        categories: [buildCategory('a', [100])],
      }),
    )
    setup()
    const item = screen.getByRole('button', { name: 'Mi banco' }).closest('li')!
    expect(within(item).getByText('Importado')).toBeInTheDocument()
    expect(screen.queryAllByText('Importado')).toHaveLength(1)
  })

  it('Escape cierra sin añadir nada', async () => {
    const { user, onAdd, onClose } = setup()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
    expect(onAdd).not.toHaveBeenCalled()
  })
})

describe('BankPicker — detalle y añadir', () => {
  it('abre un banco, vuelve a la lista y «Añadir al borrador» empieza deshabilitado', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Cultura general' }))
    expect(screen.getByRole('heading', { name: 'Cultura general' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Añadir al borrador' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Volver a los bancos' }))
    expect(screen.getByRole('list', { name: 'Bancos disponibles' })).toBeInTheDocument()
  })

  it('añade una categoría entera y avisa con el resumen', async () => {
    const { user, onAdd } = setup()
    await user.click(screen.getByRole('button', { name: 'Cultura general' }))
    const geo = screen.getByRole('group', { name: 'Geografía' })
    await user.click(within(geo).getByRole('checkbox', { name: 'Seleccionar toda la categoría' }))
    await user.click(screen.getByRole('button', { name: 'Añadir al borrador' }))
    expect(onAdd).toHaveBeenCalledOnce()
    const [added, message] = onAdd.mock.calls[0]
    expect(added.categories.map((c: { name: string }) => c.name)).toContain('Geografía')
    expect(message).toBe('Añadida 1 categoría y 3 preguntas')
  })

  it('añade solo las preguntas sueltas marcadas', async () => {
    const { user, onAdd } = setup()
    await user.click(screen.getByRole('button', { name: 'Fiesta multimedia' }))
    await user.click(screen.getByRole('checkbox', { name: /^100 · Audio:/ }))
    await user.click(screen.getByRole('checkbox', { name: /^300 · Reto: mímica:/ }))
    await user.click(screen.getByRole('button', { name: 'Añadir al borrador' }))
    const [added, message] = onAdd.mock.calls[0]
    expect(message).toContain('Añadidas 2 categorías y 2 preguntas')
    expect(added.categories).toHaveLength(3)
  })

  it('con exceso de preguntas no añade nada y explica el límite', async () => {
    const { user, onAdd } = setup(game([100, 200]))
    await user.click(screen.getByRole('button', { name: 'Cultura general' }))
    const geo = screen.getByRole('group', { name: 'Geografía' })
    await user.click(within(geo).getByRole('checkbox', { name: 'Seleccionar toda la categoría' }))
    await user.click(screen.getByRole('button', { name: 'Añadir al borrador' }))
    expect(onAdd).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'La partida tiene 2 filas: marca como máximo 2 preguntas de «Geografía» (has marcado 3)',
    )
  })
})
