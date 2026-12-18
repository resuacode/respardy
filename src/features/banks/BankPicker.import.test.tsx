import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buildCategory, buildGame } from '../../domain/__fixtures__/builders'
import { useBankStore } from './bankStore'
import { BankPicker } from './BankPicker'

// Varias interacciones con user-event y bancos reales: el límite de 5 s es justo si la máquina va cargada
vi.setConfig({ testTimeout: 20_000 })

const bankJson = (id = 'mio', title = 'Mi banco') =>
  JSON.stringify({
    schemaVersion: 1,
    id,
    title,
    categories: [buildCategory('a', [10, 20, 30], { name: 'Propia' })],
  })

const file = (text: string, name = 'banco.json') =>
  new File([text], name, { type: 'application/json' })

beforeEach(() => useBankStore.setState({ imported: [], importErrors: [], notice: null }))

function setup() {
  const game = buildGame({ rows: [100, 200, 300] })
  const onAdd = vi.fn()
  render(<BankPicker game={game} onAdd={onAdd} onClose={() => {}} />)
  return { user: userEvent.setup(), onAdd }
}

const upload = (user: ReturnType<typeof userEvent.setup>, text: string) =>
  user.upload(screen.getByLabelText('Archivo de banco'), file(text))

describe('BankPicker — importar', () => {
  it('avisa de que los bancos importados duran hasta recargar', () => {
    setup()
    expect(
      screen.getByText('Los bancos importados duran hasta que recargues la página'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Importar banco…' })).toBeInTheDocument()
  })

  it('un banco válido aparece como «Importado», con aviso, y se puede usar', async () => {
    const { user, onAdd } = setup()
    await upload(user, bankJson())
    const item = (await screen.findByRole('button', { name: 'Mi banco' })).closest('li')!
    expect(within(item).getByText('Importado')).toBeInTheDocument()
    expect(screen.getByRole('status', { name: 'Resultado de la importación' })).toHaveTextContent(
      'Banco «Mi banco» importado',
    )
    await user.click(screen.getByRole('button', { name: 'Mi banco' }))
    await user.click(screen.getByRole('checkbox', { name: 'Seleccionar toda la categoría' }))
    await user.click(screen.getByRole('button', { name: 'Añadir al borrador' }))
    expect(onAdd.mock.calls[0][0].categories.map((c: { name: string }) => c.name)).toContain(
      'Propia',
    )
  })

  it('un archivo inválido lista todos los errores en español y no cambia la lista', async () => {
    const { user } = setup()
    const before = screen.getAllByRole('listitem').length
    await upload(
      user,
      JSON.stringify({
        schemaVersion: 1,
        id: 'x',
        title: '',
        categories: [
          { id: 'c', name: 'Cine', questions: [{ type: 'open', points: 100, prompt: '' }] },
        ],
      }),
    )
    const alert = await screen.findByRole('alert')
    expect(
      within(alert).getByRole('heading', { name: 'No se ha podido importar' }),
    ).toBeInTheDocument()
    expect(within(alert).getAllByRole('listitem').length).toBeGreaterThanOrEqual(2)
    expect(alert).toHaveTextContent('Cine')
    expect(
      screen.getByRole('list', { name: 'Bancos disponibles' }).querySelectorAll('li'),
    ).toHaveLength(before)
  })

  it('un archivo de partida explica que no es un banco', async () => {
    const { user } = setup()
    await upload(user, JSON.stringify(buildGame()))
    expect(await screen.findByRole('alert')).toHaveTextContent('es una partida, no un banco')
  })

  it('un archivo que no es JSON da un único mensaje claro', async () => {
    const { user } = setup()
    await upload(user, 'esto no es json')
    const alert = await screen.findByRole('alert')
    expect(within(alert).getAllByRole('listitem')).toHaveLength(1)
    expect(alert).toHaveTextContent('El archivo no es un JSON válido')
  })

  it('reimportar el mismo id no duplica el banco', async () => {
    const { user } = setup()
    await upload(user, bankJson('mio', 'Primero'))
    await upload(user, bankJson('mio', 'Segundo'))
    expect(await screen.findByRole('button', { name: 'Segundo' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Primero' })).toBeNull()
  })
})
