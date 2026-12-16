import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildGame } from '../../domain/__fixtures__/builders'
import { loadDrafts } from '../../store/draftPersistence'
import { renderEditor, resetEditor, seed } from './testUtils'

describe('EditorListPage', () => {
  beforeEach(() => resetEditor())

  it('sin partidas: título, aviso y «Nueva partida» abre el formulario', async () => {
    renderEditor()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Editor de partidas' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Aún no tienes partidas')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Nueva partida' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Partida nueva' })).toBeInTheDocument()
    expect(loadDrafts().drafts).toHaveLength(1)
  })

  it('lista título, resumen y estado de cada partida', () => {
    seed()
    seed(buildGame({ id: 'g2', title: 'Rota', teams: [] }))
    renderEditor()
    const list = screen.getByRole('list', { name: 'Partidas guardadas' })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('Mi partida')
    expect(items[0]).toHaveTextContent('2 categorías')
    expect(items[0]).toHaveTextContent('2 equipos')
    expect(items[0]).toHaveTextContent('Válida')
    expect(items[1]).toHaveTextContent('Rota')
    expect(items[1]).toHaveTextContent(/\d+ (error|errores)/)
  })

  it('«Editar» abre el formulario de esa partida', async () => {
    seed()
    renderEditor()
    await userEvent.click(screen.getByRole('link', { name: 'Editar Mi partida' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Mi partida' })).toBeInTheDocument()
  })

  it('duplicar crea una copia independiente', async () => {
    seed()
    renderEditor()
    await userEvent.click(screen.getByRole('button', { name: 'Duplicar Mi partida' }))
    expect(screen.getByRole('link', { name: 'Editar Mi partida (copia)' })).toBeInTheDocument()
    expect(loadDrafts().drafts).toHaveLength(2)
  })

  it('borrar pide confirmación: cancelar no borra y confirmar sí', async () => {
    seed()
    renderEditor()
    const borrar = screen.getByRole('button', { name: 'Borrar Mi partida' })
    await userEvent.click(borrar)
    const dialog = screen.getByRole('alertdialog', { name: '¿Borrar «Mi partida»?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(borrar).toHaveFocus()
    expect(loadDrafts().drafts).toHaveLength(1)

    await userEvent.click(borrar)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(loadDrafts().drafts).toHaveLength(1)

    await userEvent.click(borrar)
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Borrar' }),
    )
    expect(screen.queryByRole('link', { name: 'Editar Mi partida' })).not.toBeInTheDocument()
    expect(loadDrafts().drafts).toHaveLength(0)
  })

  it('«Jugar» está deshabilitado en una partida con errores', () => {
    seed(buildGame({ id: 'g2', title: 'Rota', teams: [] }))
    renderEditor()
    expect(screen.getByRole('button', { name: 'Jugar Rota' })).toBeDisabled()
  })

  it('avisa si los datos guardados no se podían leer y si falla el guardado', () => {
    localStorage.setItem('respardy:drafts:v1', '{roto')
    renderEditor()
    expect(screen.getByRole('status')).toHaveTextContent(/no se han podido leer/i)
  })
})
