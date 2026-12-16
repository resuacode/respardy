import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { loadDrafts } from '../../store/draftPersistence'
import { renderEditor, resetEditor, seed } from './testUtils'

const saved = () => loadDrafts().drafts[0].game

describe('equipos', () => {
  beforeEach(() => {
    resetEditor()
    seed()
    renderEditor('/editor/g1')
  })

  it('alta y baja con confirmación; mínimo 1', async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Añadir equipo' }))
    expect(saved().teams).toHaveLength(3)
    await userEvent.click(screen.getByRole('button', { name: 'Quitar equipo 3' }))
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }),
    )
    expect(saved().teams).toHaveLength(3)
    await userEvent.click(screen.getByRole('button', { name: 'Quitar equipo 3' }))
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Quitar equipo' }),
    )
    expect(saved().teams).toHaveLength(2)
    await userEvent.click(screen.getByRole('button', { name: 'Quitar equipo 2' }))
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Quitar equipo' }),
    )
    expect(screen.getByRole('button', { name: 'Quitar equipo 1' })).toBeDisabled()
  })

  it('el color se edita como texto o con el selector y ambos quedan sincronizados', async () => {
    const team = within(screen.getByRole('group', { name: 'Equipo 1' }))
    const text = team.getByRole('textbox', { name: 'Color' })
    await userEvent.clear(text)
    await userEvent.type(text, '#ff0000')
    expect(saved().teams[0].color).toBe('#ff0000')
    expect(team.getByLabelText('Elegir color')).toHaveValue('#ff0000')
  })

  it('miembros: añadir, quitar y reordenar; sin miembros sigue siendo válido', async () => {
    const team = () => within(screen.getByRole('group', { name: 'Equipo 1' }))
    await userEvent.click(team().getByRole('button', { name: 'Añadir miembro' }))
    await userEvent.type(team().getByRole('textbox', { name: 'Miembro 1' }), 'Ana')
    await userEvent.click(team().getByRole('button', { name: 'Añadir miembro' }))
    await userEvent.type(team().getByRole('textbox', { name: 'Miembro 2' }), 'Bea')
    await userEvent.click(team().getByRole('button', { name: 'Subir miembro 2' }))
    expect(saved().teams[0].members).toStrictEqual(['Bea', 'Ana'])
    await userEvent.click(team().getByRole('button', { name: 'Quitar miembro 1' }))
    await userEvent.click(team().getByRole('button', { name: 'Quitar miembro 1' }))
    expect(saved().teams[0]).not.toHaveProperty('members')
    expect(screen.getByRole('region', { name: 'Resumen de errores' })).toHaveTextContent('válida')
  })
})

describe('filas, categorías y ajustes', () => {
  beforeEach(() => {
    resetEditor()
    seed()
    renderEditor('/editor/g1')
  })

  it('añadir una fila crea una casilla en cada categoría', async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Añadir fila' }))
    expect(saved().rows).toStrictEqual([100, 200, 300])
    for (const name of ['Categoría 1', 'Categoría 2']) {
      expect(
        within(screen.getByRole('group', { name })).getByRole('group', { name: 'Pregunta de 300' }),
      ).toBeInTheDocument()
    }
    // la pregunta nueva está vacía: el motor lo señala junto a su campo
    expect(
      within(screen.getByRole('group', { name: 'Categoría 1' })).getAllByRole('textbox', {
        name: 'Enunciado',
      })[2],
    ).toBeInvalid()
  })

  it('cambiar el valor de una fila actualiza sus preguntas', async () => {
    const row = screen.getByRole('spinbutton', { name: 'Valor de la fila 2' })
    await userEvent.clear(row)
    await userEvent.type(row, '250')
    expect(saved().rows).toStrictEqual([100, 250])
    expect(saved().categories[0].questions[1].points).toBe(250)
  })

  it('quitar una fila con contenido pide confirmación; el mínimo es 1', async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Quitar fila 2' }))
    const dialog = screen.getByRole('alertdialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Quitar fila' }))
    expect(saved().rows).toStrictEqual([100])
    expect(screen.getByRole('button', { name: 'Quitar fila 1' })).toBeDisabled()
  })

  it('categorías: alta, modo y baja con confirmación', async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Añadir categoría' }))
    expect(saved().categories).toHaveLength(3)
    const cat = () => within(screen.getByRole('group', { name: 'Categoría 3' }))
    await userEvent.selectOptions(cat().getByRole('combobox', { name: 'Modo' }), 'Individual')
    expect(saved().categories[2].mode).toBe('individual')
    expect(cat().getByRole('combobox', { name: 'Modo' })).toBeValid()
    await userEvent.click(screen.getByRole('button', { name: 'Quitar categoría 3' }))
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Quitar categoría' }),
    )
    expect(saved().categories).toHaveLength(2)
  })

  it('ajustes: penalizar, robo y tiempo por defecto', async () => {
    await userEvent.click(screen.getByRole('checkbox', { name: 'Permitir robo' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Penalizar fallos' }))
    const t = screen.getByRole('spinbutton', { name: 'Tiempo por defecto (s)' })
    await userEvent.clear(t)
    await userEvent.type(t, '45')
    expect(saved().settings).toStrictEqual({
      allowSteal: true,
      penalizeWrong: true,
      timerDefault: 45,
    })
  })

  it('el robo activado en el editor solo aparece en el juego tras un Fallo', async () => {
    await userEvent.click(screen.getByRole('checkbox', { name: 'Permitir robo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Jugar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Categoría c1 100' }))
    expect(screen.queryByRole('group', { name: 'Equipo que roba' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Fallo' }))
    expect(screen.getByRole('group', { name: 'Equipo que roba' })).toBeInTheDocument()
  })
})
