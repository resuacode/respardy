import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildCategory, buildGame, buildTeam } from '../../domain/__fixtures__/builders'
import { renderEditor, resetEditor, seed } from './testUtils'

describe('EditorPage: validación en vivo', () => {
  beforeEach(() => resetEditor())

  it('una partida válida lo indica y habilita «Jugar»', () => {
    seed()
    renderEditor('/editor/g1')
    expect(screen.getByRole('region', { name: 'Resumen de errores' })).toHaveTextContent(
      'La partida es válida',
    )
    expect(screen.getByRole('button', { name: 'Jugar' })).toBeEnabled()
  })

  it('título vacío: error junto al campo, campo inválido y «Jugar» deshabilitado', async () => {
    seed()
    renderEditor('/editor/g1')
    const title = screen.getByRole('textbox', { name: 'Título' })
    await userEvent.clear(title)
    expect(title).toBeInvalid()
    const msg = screen.getByText(/^Error: .*/, {
      selector: `#${title.getAttribute('aria-describedby')}`,
    })
    expect(msg).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Jugar' })).toBeDisabled()
    expect(screen.getByRole('region', { name: 'Resumen de errores' })).toHaveTextContent(
      /1 error\b/,
    )
    await userEvent.type(title, 'Algo')
    expect(title).toBeValid()
    expect(screen.getByRole('button', { name: 'Jugar' })).toBeEnabled()
  })

  it('el color de un equipo mal escrito se marca en su campo', () => {
    seed(buildGame({ id: 'g1', teams: [buildTeam('a'), buildTeam('b', { color: 'rojo' })] }))
    renderEditor('/editor/g1')
    const team = screen.getByRole('group', { name: 'Equipo 2' })
    expect(within(team).getByRole('textbox', { name: 'Color' })).toBeInvalid()
    expect(within(team).getByText(/^Error:/)).toBeInTheDocument()
  })

  it('una fila repetida se marca en el campo de la fila', () => {
    seed(buildGame({ id: 'g1', rows: [100, 100] }))
    renderEditor('/editor/g1')
    expect(screen.getByRole('spinbutton', { name: 'Valor de la fila 2' })).toBeInvalid()
  })

  it('un error de estructura (falta la pregunta de una fila) aparece en el bloque de la categoría', () => {
    const cat = buildCategory('c1', [100, 200])
    cat.questions.pop()
    seed(buildGame({ id: 'g1', categories: [cat] }))
    renderEditor('/editor/g1')
    const block = screen.getByRole('group', { name: 'Categoría 1' })
    expect(within(block).getByText(/Error: Falta la pregunta de 200/)).toBeInTheDocument()
  })

  it('el resumen lista los errores y cada botón enfoca su campo', async () => {
    seed(buildGame({ id: 'g1', title: '' }))
    renderEditor('/editor/g1')
    const summary = screen.getByRole('region', { name: 'Resumen de errores' })
    await userEvent.click(within(summary).getByRole('button', { name: /Título/ }))
    expect(screen.getByRole('textbox', { name: 'Título' })).toHaveFocus()
  })

  it('no hay reglas propias: el mensaje mostrado es el que devuelve el motor', async () => {
    seed(buildGame({ id: 'g1', title: '' }))
    renderEditor('/editor/g1')
    const { validateGame } = await import('../../domain')
    const r = validateGame(buildGame({ id: 'g1', title: '' }))
    expect(
      !r.ok && screen.getByRole('region', { name: 'Resumen de errores' }).textContent,
    ).toContain(!r.ok ? r.error[0].message : '')
  })
})
