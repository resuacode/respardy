import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buildGame } from '../../domain/__fixtures__/builders'
import { loadDrafts } from '../../store/draftPersistence'
import { useDraftStore } from '../../store/draftStore'
import { renderEditor, resetEditor, seed } from './testUtils'

describe('EditorPage: formulario básico', () => {
  beforeEach(() => resetEditor())

  it('muestra título, filas, equipos, ajustes y categorías con sus preguntas', () => {
    seed()
    renderEditor('/editor/g1')
    expect(screen.getByRole('textbox', { name: 'Título' })).toHaveValue('Mi partida')
    expect(screen.getByRole('group', { name: 'Valores de fila' })).toBeInTheDocument()
    expect(screen.getByRole('spinbutton', { name: 'Valor de la fila 2' })).toHaveValue(200)
    expect(screen.getByRole('group', { name: 'Equipo 2' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Permitir robo' })).not.toBeChecked()
    expect(screen.getByRole('spinbutton', { name: 'Tiempo por defecto (s)' })).toHaveValue(30)
    const cat = screen.getByRole('group', { name: 'Categoría 2' })
    expect(within(cat).getByRole('group', { name: 'Pregunta de 200' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a la lista' })).toBeInTheDocument()
  })

  it('editar el título y un enunciado actualiza el borrador y lo guarda', async () => {
    seed()
    renderEditor('/editor/g1')
    const title = screen.getByRole('textbox', { name: 'Título' })
    await userEvent.clear(title)
    await userEvent.type(title, 'Otra')
    expect(screen.getByRole('heading', { level: 1, name: 'Otra' })).toBeInTheDocument()
    const q = within(
      within(screen.getByRole('group', { name: 'Categoría 1' })).getByRole('group', {
        name: 'Pregunta de 100',
      }),
    ).getByRole('textbox', { name: 'Enunciado' })
    await userEvent.clear(q)
    await userEvent.type(q, 'Nuevo')
    const saved = loadDrafts().drafts[0].game
    expect(saved.title).toBe('Otra')
    expect(saved.categories[0].questions[0].prompt).toBe('Nuevo')
    expect(screen.getByRole('status', { name: 'Estado de guardado' })).toHaveTextContent('Guardado')
  })

  it('un id desconocido muestra el aviso y el enlace a la lista', () => {
    renderEditor('/editor/nada')
    expect(screen.getByText('No se encuentra esta partida')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a la lista' })).toBeInTheDocument()
  })

  it('autoguardado: un borrador con errores se guarda y sobrevive al desmontar', async () => {
    seed()
    const { unmount } = renderEditor('/editor/g1')
    await userEvent.clear(screen.getByRole('textbox', { name: 'Título' }))
    unmount()
    expect(loadDrafts().drafts[0].game.title).toBe('')
    useDraftStore.setState({ drafts: [], loaded: false })
    renderEditor('/editor/g1')
    expect(screen.getByRole('textbox', { name: 'Título' })).toHaveValue('')
  })

  it('si falla el guardado avisa y ofrece exportar', async () => {
    seed()
    renderEditor('/editor/g1')
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('lleno')
    })
    await userEvent.type(screen.getByRole('textbox', { name: 'Título' }), 'x')
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent(/no se están guardando/i)
    expect(within(alert).getByRole('button', { name: 'Exportar' })).toBeInTheDocument()
    spy.mockRestore()
  })

  it('un borrador importado con las preguntas desordenadas se alinea con las filas', () => {
    const g = buildGame({ id: 'g1' })
    g.categories[0].questions.reverse()
    seed(g)
    renderEditor('/editor/g1')
    const cat = screen.getByRole('group', { name: 'Categoría 1' })
    const groups = within(cat).getAllByRole('group', { name: /^Pregunta de/ })
    expect(groups.map((g) => within(g).getByRole('textbox', { name: 'Enunciado' }))).toHaveLength(2)
    expect(within(groups[0]).getByRole('textbox', { name: 'Enunciado' })).toHaveValue(
      'Pregunta de 100',
    )
  })
})
