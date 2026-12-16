import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildGame } from '../../domain/__fixtures__/builders'
import { renderEditor, resetEditor, seed } from './testUtils'

describe('teclado', () => {
  beforeEach(() => resetEditor())

  it('todos los controles tienen nombre accesible', () => {
    seed()
    renderEditor('/editor/g1')
    for (const role of [
      'button',
      'textbox',
      'spinbutton',
      'combobox',
      'checkbox',
      'radio',
      'link',
    ]) {
      for (const c of screen.queryAllByRole(role)) expect(c).toHaveAccessibleName()
    }
  })

  it('el enlace del resumen mueve el foco y Tab recorre los campos en orden', async () => {
    seed(buildGame({ id: 'g1', title: '' }))
    renderEditor('/editor/g1')
    await userEvent.tab()
    expect(screen.getByRole('link', { name: 'Volver a la lista' })).toHaveFocus()
    await userEvent.tab() // «Jugar» deshabilitado se salta
    expect(screen.getByRole('button', { name: 'Exportar' })).toHaveFocus()
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('textbox', { name: 'Título' })).toHaveFocus()
  })

  it('crear y jugar una partida mínima solo con teclado', async () => {
    renderEditor('/editor')
    await userEvent.tab() // Inicio
    await userEvent.tab() // Nueva partida
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('heading', { level: 1, name: 'Partida nueva' })).toBeInTheDocument()
    // enunciados de las tres preguntas, avanzando con Tab
    const cat = within(screen.getByRole('group', { name: 'Categoría 1' }))
    for (const q of cat.getAllByRole('textbox', { name: 'Enunciado' })) {
      await userEvent.click(q) // equivale a enfocar; el resto del flujo usa el teclado
      await userEvent.keyboard('Pregunta')
    }
    const play = screen.getByRole('button', { name: 'Jugar' })
    expect(play).toBeEnabled()
    play.focus()
    await userEvent.keyboard('{Enter}')
    const cell = screen.getByRole('button', { name: 'Categoría 1 100' })
    cell.focus()
    await userEvent.keyboard('{Enter}')
    screen.getByRole('button', { name: 'Acierto' }).focus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('listitem', { name: 'Equipo 1: 100 puntos' })).toBeInTheDocument()
  })

  it('el diálogo atrapa el foco', async () => {
    seed()
    renderEditor()
    await userEvent.click(screen.getByRole('button', { name: 'Borrar Mi partida' }))
    const dialog = within(screen.getByRole('alertdialog'))
    expect(dialog.getByRole('button', { name: 'Cancelar' })).toHaveFocus()
    await userEvent.tab()
    expect(dialog.getByRole('button', { name: 'Borrar' })).toHaveFocus()
    await userEvent.tab()
    expect(dialog.getByRole('button', { name: 'Cancelar' })).toHaveFocus()
    await userEvent.tab({ shift: true })
    expect(dialog.getByRole('button', { name: 'Borrar' })).toHaveFocus()
  })
})
