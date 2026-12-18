import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buildCategory, buildGame } from '../../domain/__fixtures__/builders'
import { renderEditor, resetEditor, seed } from '../editor/testUtils'

// Varias interacciones con user-event y bancos reales: el límite de 5 s es justo si la máquina va cargada
vi.setConfig({ testTimeout: 20_000 })

const seedGame = () =>
  seed(
    buildGame({
      id: 'g1',
      title: 'Mi partida',
      rows: [100, 200, 300],
      categories: [buildCategory('x', [100, 200, 300])],
    }),
  )

describe('bancos con teclado', () => {
  beforeEach(() => resetEditor())

  it('el foco no sale del diálogo con Tab y Escape lo devuelve al botón', async () => {
    const user = userEvent.setup()
    seedGame()
    renderEditor('/editor/g1')
    const opener = screen.getByRole('button', { name: 'Añadir desde un banco' })
    opener.focus()
    await user.keyboard('{Enter}')
    const dialog = screen.getByRole('dialog', { name: 'Añadir desde un banco' })
    expect(dialog).toContainElement(document.activeElement as HTMLElement)
    for (let i = 0; i < 12; i++) {
      await user.tab()
      expect(dialog).toContainElement(document.activeElement as HTMLElement)
    }
    for (let i = 0; i < 12; i++) {
      await user.tab({ shift: true })
      expect(dialog).toContainElement(document.activeElement as HTMLElement)
    }
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })

  it('elegir banco, marcar con Espacio y añadir con Enter, solo con teclado', async () => {
    const user = userEvent.setup()
    seedGame()
    renderEditor('/editor/g1')
    screen.getByRole('button', { name: 'Añadir desde un banco' }).focus()
    await user.keyboard('{Enter}')
    screen.getByRole('button', { name: 'Cultura general' }).focus()
    await user.keyboard('{Enter}')
    const geo = screen.getByRole('group', { name: 'Geografía' })
    within(geo).getByRole('checkbox', { name: 'Seleccionar toda la categoría' }).focus()
    await user.keyboard(' ')
    for (const box of within(geo).getAllByRole('checkbox')) expect(box).toBeChecked()
    const add = screen.getByRole('button', { name: 'Añadir al borrador' })
    add.focus()
    await user.keyboard('{Enter}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(
      screen.getByRole('status', { name: 'Resultado de añadir desde un banco' }),
    ).toHaveTextContent('Añadida 1 categoría y 3 preguntas')
  })

  it('«Guardar como banco» se cierra con Escape y devuelve el foco', async () => {
    const user = userEvent.setup()
    seedGame()
    renderEditor('/editor/g1')
    const opener = screen.getByRole('button', { name: 'Guardar como banco' })
    opener.focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('textbox', { name: 'Título del banco' })).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(opener).toHaveFocus()
  })
})
